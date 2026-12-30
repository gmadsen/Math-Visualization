// ABOUTME: The charts of the online learning page as data: four modes (game, commit, race, weigh), each with its
// ABOUTME: mathematics, its goals or question, its readout and its picture in pixels.
// @ts-check
//
// No DOM and no library: the build draws the static form from scene() and the
// live figure (bandit-curves.mjs) uses the same call. Unit tests:
// scripts/test-bandit-curves.mjs.

import { aroundPoint, boxAt, placeLabels, plotFrame } from './layout.mjs';

/** @typedef {import('./layout.mjs').Pt} Pt */
/** @typedef {[number, number]} V */
/** @typedef {'game' | 'commit' | 'race' | 'weigh'} Mode */
/**
 * @typedef {object} State
 * @property {number} p  game: how often the keeper jumps left; weigh: the probability of the arm
 * @property {number} m  commit: pulls of each arm before the learner commits
 * @property {number} gap  commit, race: the difference of the two mean rewards
 * @property {boolean} shown  race: whether the curves are drawn
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The chance of a goal: rows are the keeper's jump, columns the kicker's side; left first. */
export const GOAL_CHANCE = [[0.4, 0.85], [0.9, 0.6]];
/** The chance of a goal when the keeper jumps left with probability p and the kicker shoots to `side`. @param {number} p @param {number} side */
export const scored = (p, side) => p * GOAL_CHANCE[0][side] + (1 - p) * GOAL_CHANCE[1][side];
/** The chance of a goal against the kicker's best answer. @param {number} p */
export const worst = (p) => Math.max(scored(p, 0), scored(p, 1));

export const PULLS = 1000, SD = 0.5;
/** The normal distribution function, to about 1e-7 (Abramowitz and Stegun 26.2.17). @param {number} x */
export function phi(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x)), tail = 0.3989422804 * Math.exp((-x * x) / 2) * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return x > 0 ? 1 - tail : tail;
}
/** The mean regret in 1000 pulls of two arms with normal rewards of standard deviation 1/2: m pulls of each, then the better average. @param {number} m @param {number} gap */
export const commitRegret = (m, gap) => m * gap + (PULLS - 2 * m) * gap * phi((-gap * Math.sqrt(2 * m)) / (2 * SD));
const GAPS = Array.from({ length: 100 }, (_, i) => (i + 1) / 100);
/** The largest mean regret for a gap in 0.01, …, 1. @param {number} m */
export const worstGap = (m) => { let g = 0.01; for (const x of GAPS) if (commitRegret(m, x) > commitRegret(m, g)) g = x; return { gap: g, regret: commitRegret(m, g) }; };

export const RACE = 2000, RUNS = 200;
/** @typedef {'greedy' | 'explore' | 'ucb' | 'thompson'} Rule */
/** @type {Rule[]} */
export const RULES = ['greedy', 'explore', 'ucb', 'thompson'];
/** Random numbers in [0, 1) that are the same on every visit (mulberry32). @param {number} seed */
function random(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** @type {Map<string, number[]>} */
const runs = new Map();
/**
 * The regret of a rule after 0, 100, …, 2000 pulls of two arms with normal
 * rewards of standard deviation 1/2, averaged over 200 runs with fixed random numbers.
 * @param {Rule} rule @param {number} gap
 */
export function race(rule, gap) {
  const key = `${rule} ${gap}`, known = runs.get(key);
  if (known) return known;
  const u = random(5), out = Array(RACE / 100 + 1).fill(0);
  let spare = /** @type {number | null} */ (null);
  const normal = () => { if (spare !== null) { const x = spare; spare = null; return x; } const r = Math.sqrt(-2 * Math.log(1 - u())), a = 2 * Math.PI * u(); spare = r * Math.sin(a); return r * Math.cos(a); };
  for (let k = 0; k < RUNS; k++) {
    const n = [0, 0], sum = [0, 0];
    const index = (/** @type {number} */ a, /** @type {number} */ t) => sum[a] / n[a] + (rule === 'ucb' ? Math.sqrt((2 * Math.log(t)) / n[a]) : rule === 'thompson' ? (SD * normal()) / Math.sqrt(n[a]) : 0);
    for (let t = 1; t <= RACE; t++) {
      const a = t <= 2 ? t - 1 : rule === 'explore' && u() < 0.1 ? (u() < 0.5 ? 0 : 1) : index(0, t) >= index(1, t) ? 0 : 1;
      n[a]++;
      sum[a] += (a === 0 ? gap : 0) + SD * normal();
      if (t % 100 === 0) out[t / 100] += (n[1] * gap) / RUNS;
    }
  }
  runs.set(key, out);
  return out;
}

/** The true loss of the arm in `weigh`. */
export const LOSS = 0.6;
/** The estimate when the arm is pulled, and its mean square. @param {number} p */
export const estimate = (p) => ({ value: LOSS / p, square: LOSS ** 2 / p });

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @typedef {{ x: V, y: V, square: boolean, title: string, every?: { x?: number, y?: number } }} ChartSpec */
/** @type {Record<Mode, ChartSpec[]>} */
export const CHARTS = {
  game: [{ x: [0, 1], y: [0, 1], square: true, title: 'p across, chance of a goal up', every: { x: 0.2, y: 0.2 } }],
  commit: [{ x: [0, 100], y: [0, 140], square: false, title: 'm across, regret up', every: { x: 20, y: 20 } }, { x: [0, 1], y: [0, 140], square: false, title: 'gap across, regret up', every: { x: 0.2, y: 20 } }],
  race: [{ x: [0, RACE], y: [0, 120], square: false, title: 'pulls across, regret up', every: { x: 500, y: 20 } }],
  weigh: [{ x: [-1.4, 12], y: [0, 1], square: false, title: 'estimate across, probability up', every: { x: 2, y: 0.5 } }],
};
/** The size the build draws each mode at. @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'game' ? [440, 440] : mode === 'weigh' ? [760, 240] : [760, 340]);
/** @typedef {{ id: string, name?: string, chart: number, bare?: boolean }} FigureMark  one with a `name` is the reader's to move; a `bare` one is a name without a point */
/** @type {Record<Mode, FigureMark[]>} */
export const MARKS = {
  game: [{ id: 'left', chart: 0, bare: true }, { id: 'right', chart: 0, bare: true }, { id: 'p', name: 'p', chart: 0 }],
  commit: [{ id: 'worst', chart: 1 }, { id: 'now', chart: 1 }, { id: 'm', name: 'm', chart: 0 }],
  race: RULES.map((id) => ({ id, chart: 0, bare: true })),
  weigh: [{ id: 'mean', chart: 0, bare: true }, { id: 'none', chart: 0 }, { id: 'some', chart: 0 }],
};
/** @type {Partial<Record<Mode, { key: 'p' | 'gap', label: string, min: number, max: number, step: number }>>} */
export const SLIDER = {
  commit: { key: 'gap', label: 'gap $\\Delta$', min: 0.05, max: 1, step: 0.05 },
  race: { key: 'gap', label: 'gap $\\Delta$', min: 0.1, max: 0.5, step: 0.1 },
  weigh: { key: 'p', label: 'probability $p$', min: 0.05, max: 1, step: 0.05 },
};
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => ({ p: mode === 'game' ? 0.7 : 0.5, m: 60, gap: mode === 'race' ? 0.2 : 0.3, shown: false });
/** The state with the reader's point taken to x: p on the 0.01 grid, or m a whole number from 1 to 100. @param {Mode} mode @param {State} s @param {number} x @returns {State} */
export const moved = (mode, s, x) => (mode === 'game' ? { ...s, p: +Math.min(1, Math.max(0, x)).toFixed(2) } : { ...s, m: Math.min(100, Math.max(1, Math.round(x))) });

const RULE_NAMES = { greedy: 'greedy', explore: '10% random', ucb: 'UCB', thompson: 'Thompson' };
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'game') return `$p=${s.p.toFixed(2)}$. Chance of a goal: $${scored(s.p, 0).toFixed(3)}$ if the kicker shoots left, $${scored(s.p, 1).toFixed(3)}$ if right. A kicker who knows $p$ scores with probability $${worst(s.p).toFixed(3)}$.`;
  if (mode === 'commit') { const w = worstGap(s.m); return `$m=${s.m}$, $\\Delta=${s.gap.toFixed(2)}$: regret $${commitRegret(s.m, s.gap).toFixed(1)}$. For this $m$ the worst gap is $${w.gap.toFixed(2)}$, with regret $${w.regret.toFixed(1)}$.`; }
  if (mode === 'race') return s.shown ? `$\\Delta=${s.gap.toFixed(1)}$. Mean regret after $${RACE}$ pulls: ${RULES.map((r) => `${RULE_NAMES[r]}: $${race(r, s.gap)[RACE / 100].toFixed(0)}$`).join(', ')}.` : 'The curves appear after your prediction.';
  const e = estimate(s.p);
  return `$p=${s.p.toFixed(2)}$. The estimate is $0$ or $${+e.value.toFixed(2)}$. Its mean is $${LOSS}$, its mean square $${+e.square.toFixed(3)}$.`;
}
/** @param {Mode} mode @param {State} s */
export const describe = (mode, s) => (mode === 'game' ? `p = ${s.p.toFixed(2)}, a goal with probability ${worst(s.p).toFixed(3)} at worst.` : `m = ${s.m}, regret ${commitRegret(s.m, s.gap).toFixed(1)}.`) + ' Left and right arrow keys move it.';

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Partial<Record<Mode, Goal[]>>} */
export const GOALS = {
  game: [
    {
      goal: 'The kicker always shoots left. Choose the best $p$ against that.',
      check: ({ p }) => p === 1 || `the chance of a goal is $${scored(p, 0).toFixed(3)}$. A larger $p$ is better.`,
      why: 'Against a fixed choice one pure answer is always among the best. But a kicker who knows $p=1$ shoots right, and then scores with probability $0.85$.',
    },
    {
      goal: 'The kicker knows your $p$. Choose $p$ so that a goal has probability at most $0.7$.',
      check: ({ p }) => worst(p) < 0.7 + 1e-9 || `the kicker shoots ${scored(p, 0) > scored(p, 1) ? 'left' : 'right'} and scores with probability $${worst(p).toFixed(3)}$.`,
      why: 'At $p=0.4$ both sides give $0.7$, and it does not help the kicker to know $p$.',
      hint: 'Look at the higher of the two lines.',
    },
    {
      goal: 'The kicker knows your $p$. Choose $p$ so that a goal has probability less than $0.7$.',
      impossible: true,
      check: ({ p }) => `the kicker scores with probability $${worst(p).toFixed(3)}$.`,
      why: 'A kicker who shoots left with probability $\\frac13$ scores with probability $0.7$, whichever way the keeper jumps. That proves it without a search through all $p$.',
    },
  ],
  commit: [
    {
      goal: 'Keep $\\Delta=0.3$. Bring the regret under $13$.',
      check: ({ m, gap }) => (gap !== 0.3 ? '$\\Delta$ is not $0.3$.' : commitRegret(m, gap) < 13 || `the regret is $${commitRegret(m, gap).toFixed(1)}$.`),
      why: 'With few trials you often commit to the wrong arm. With many you pay $\\Delta$ for each trial of it. The best $m$ lies between, near $30$, but to find it you had to know $\\Delta$.',
      hint: 'Move the yellow point to the lowest place of its curve.',
    },
    {
      goal: 'Choose one $m$ for which the regret is less than $30$, whatever the gap is.',
      check: ({ m }) => { const w = worstGap(m); return w.regret < 30 || `at $\\Delta=${w.gap.toFixed(2)}$ the regret is $${w.regret.toFixed(1)}$.`; },
      why: 'The worst gap is neither large nor tiny: a large one is soon seen, and a tiny one costs little.',
      hint: 'The chart on the right shows the regret for every gap. The pink point is its highest place.',
    },
    {
      goal: 'Choose one $m$ for which the regret is less than $20$, whatever the gap is.',
      impossible: true,
      check: ({ m }) => { const w = worstGap(m); return `at $\\Delta=${w.gap.toFixed(2)}$ the regret is $${w.regret.toFixed(1)}$.`; },
      why: 'For $m\\ge20$ the gap $1$ costs at least $20$. For $m\\lt 20$ the gap $0.15$ costs more than $20$. A rule that decides once cannot suit all gaps.',
    },
  ],
  weigh: [
    {
      goal: 'Make a single estimate greater than $5$, although no loss is greater than $1$.',
      check: ({ p }) => estimate(p).value > 5 || `the estimate is at most $${+estimate(p).value.toFixed(2)}$.`,
      why: 'An arm that is hardly ever pulled must make up for all the rounds in which it was not seen.',
    },
    {
      goal: 'Find the smallest $p$ on the slider for which the mean square is at most $1$.',
      check: ({ p }) => (estimate(p).square > 1 ? `the mean square is $${+estimate(p).square.toFixed(3)}$.` : estimate(+(p - 0.05).toFixed(2)).square <= 1 ? 'a smaller $p$ will do.' : true),
      why: 'The mean square is $\\frac{0.36}p$. It is large exactly for the arms that are rarely pulled, and in the proof below it is multiplied by $p$.',
    },
    {
      goal: 'Choose $p$ so that the mean of the estimate is less than $0.6$.',
      impossible: true,
      check: ({ p }) => `the mean is $${p.toFixed(2)}\\cdot${+estimate(p).value.toFixed(3)}${Math.abs(estimate(p).value * 1000 - Math.round(estimate(p).value * 1000)) < 1e-6 ? '=' : '\\approx'}0.6$.`,
      why: 'The factor $p$ from how often we see the loss and the factor $\\frac1p$ in the estimate cancel. This is the whole purpose of dividing by $p$.',
    },
  ],
};
/** The question of `race`, answered before its curves are shown. */
export const QUESTION = {
  prompt: 'Two arms, $\\Delta=0.2$, $2000$ pulls. Which rule has the greatest regret in the end, on average?',
  options: [
    { value: 'greedy', label: 'greedy: always the arm with the better average so far' },
    { value: 'explore', label: '10% random: greedy, but each pull is random with probability $0.1$' },
    { value: 'ucb', label: 'UCB: the arm with the greater upper bound' },
    { value: 'thompson', label: 'Thompson: the arm that wins one random draw' },
  ],
  answer: 'greedy',
  explain: 'In some runs the better arm begins badly. Greedy then never tries it again and loses $\\Delta$ in every later pull. The other rules always come back. Now change $\\Delta$.',
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

export const LABEL_PX = 14, TICK_PX = 12, RADIUS = 6;
const PAD = { left: 36, right: 20, top: 28, bottom: 24 };
/** @param {string} text @param {number} px @returns {[number, number]} */
const estimateSize = (text, px) => [Math.ceil(text.length * px * 0.62), Math.ceil(px * 1.35)];
const CURVE = 'stroke-width:2.5';
const RULE_COLORS = { greedy: 'pink', explore: 'orange', ucb: 'blue', thompson: 'green' };

/**
 * The figure in a w×h px frame, in the form js/figures/panels.mjs draws: the
 * charts side by side, or one above the other when the frame is taller than wide.
 * @param {Mode} mode @param {State} s @param {number} w @param {number} h
 * @param {{ measure?: (text: string, px: number) => [number, number] }} [opts]
 */
export function scene(mode, s, w, h, { measure = estimateSize } = {}) {
  const specs = CHARTS[mode], stacked = specs.length > 1 && h > w, cw = stacked ? w : w / specs.length, ch = stacked ? h / specs.length : h;
  const charts = specs.map((c, k) => {
    const x0 = stacked ? 0 : k * cw, y0 = stacked ? k * ch : 0, aw = cw - PAD.left - PAD.right, ah = ch - PAD.top - PAD.bottom;
    const side = Math.min(aw, ah), pw = c.square ? side : aw, ph = c.square ? side : ah, left = x0 + PAD.left + (aw - pw) / 2, top = y0 + PAD.top;
    return plotFrame({ w, h, pad: { left, top, right: w - left - pw, bottom: h - top - ph }, x: c.x, y: c.y, tickPx: TICK_PX, measure, every: c.every });
  });
  /** @type {import('./panels.mjs').Stroke[]} */
  const strokes = [];
  /** @type {{ id: string, text: string, p: Pt, color: string, r?: number, more?: Pt[] }[]} */
  const all = [];
  /** @type {Pt[][]} */
  const lines = charts.flatMap((c) => c.spines);
  const px = (/** @type {number} */ c, /** @type {V} */ z) => charts[c].px(z[0], z[1]);
  /** @param {string} id @param {number} c @param {V[]} zs @param {string} css @param {boolean} [clear]  whether labels keep off it */
  const curve = (id, c, zs, css, clear = true) => {
    const ps = zs.map((z) => px(c, z));
    strokes.push({ id, chart: c, css, d: ps.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('') });
    if (clear) for (let i = 1; i < ps.length; i++) lines.push([ps[i - 1], ps[i]]);
  };
  const range = (/** @type {number} */ n) => Array.from({ length: n + 1 }, (_, i) => i / n);

  if (mode === 'game') {
    const top = [...new Set([0, 0.4, 1])];
    curve('worst', 0, top.map((p) => [p, worst(p)]), 'stroke:color-mix(in srgb, var(--yellow) 45%, var(--panel));stroke-width:9', false);
    curve('left', 0, [[0, scored(0, 0)], [1, scored(1, 0)]], `stroke:var(--blue);${CURVE}`);
    curve('right', 0, [[0, scored(0, 1)], [1, scored(1, 1)]], `stroke:var(--pink);${CURVE}`);
    all.push({ id: 'p', text: 'p', p: px(0, [s.p, worst(s.p)]), color: 'yellow' });
    all.push({ id: 'left', text: 'kicker left', p: px(0, [0.8, scored(0.8, 0)]), color: 'blue', r: 0 }, { id: 'right', text: 'kicker right', p: px(0, [0.18, scored(0.18, 1)]), color: 'pink', r: 0, more: [px(0, [0.24, scored(0.24, 1)]), px(0, [0.3, scored(0.3, 1)])] });
  } else if (mode === 'commit') {
    const w0 = worstGap(s.m);
    curve('by-m', 0, Array.from({ length: 100 }, (_, i) => /** @type {V} */ ([i + 1, commitRegret(i + 1, s.gap)])), `stroke:var(--green);${CURVE}`);
    curve('by-gap', 1, range(100).map((g) => [g, g === 0 ? 0 : commitRegret(s.m, g)]), `stroke:var(--violet);${CURVE}`);
    all.push({ id: 'm', text: 'm', p: px(0, [s.m, commitRegret(s.m, s.gap)]), color: 'yellow' });
    all.push({ id: 'now', text: 'Δ', p: px(1, [s.gap, commitRegret(s.m, s.gap)]), color: 'yellow' }, { id: 'worst', text: 'worst', p: px(1, [w0.gap, w0.regret]), color: 'pink' });
  } else if (mode === 'race') {
    for (const r of RULES) {
      if (!s.shown) { strokes.push({ id: r, chart: 0, css: `stroke:var(--${RULE_COLORS[r]});${CURVE}`, d: '' }); continue; }
      const ys = race(r, s.gap);
      curve(r, 0, ys.map((y, i) => [100 * i, y]), `stroke:var(--${RULE_COLORS[r]});${CURVE}`);
// The name goes where along its curve it is clear of the others, the far end first.
      all.push({ id: r, text: RULE_NAMES[r], p: px(0, [1700, ys[17]]), color: RULE_COLORS[r], r: 0, more: [15, 13, 11, 9, 7, 5, 18].map((i) => px(0, [100 * i, ys[i]])) });
    }
  } else {
    const e = estimate(s.p);
    curve('mean', 0, [[LOSS, 0], [LOSS, 1]], 'stroke:var(--green);stroke-width:2;stroke-dasharray:5 4');
    curve('stem0', 0, [[0, 0], [0, 1 - s.p]], 'stroke:var(--blue);stroke-width:5');
    curve('stem1', 0, [[e.value, 0], [e.value, s.p]], 'stroke:var(--yellow);stroke-width:5');
    all.push({ id: 'none', text: 'unseen', p: px(0, [0, 1 - s.p]), color: 'blue' }, { id: 'some', text: 'seen', p: px(0, [e.value, s.p]), color: 'yellow' });
    all.push({ id: 'mean', text: 'mean', p: px(0, [LOSS, 0.93]), color: 'green', r: 0, more: [0.75, 0.6, 0.45, 0.3].map((y) => px(0, [LOSS, y])) });
  }

  const bare = new Set(MARKS[mode].filter((m) => m.bare).map((m) => m.id)), dots = all.filter((a) => !bare.has(a.id)).map(({ id, p, color }) => ({ id, p, color }));
  const placed = placeLabels({
    frame: { x: 0, y: 0, w, h }, lines,
    boxes: [...charts.flatMap((c) => c.tickLabels.map((t) => t.box)), ...dots.map((d) => boxAt(d.p[0], d.p[1], 2 * RADIUS + 2, 2 * RADIUS + 2)), ...charts.map((c) => boxAt(c.plot.x + c.plot.w / 2, c.plot.y - 14, c.plot.w, 22))],
    labels: all.map((a) => { const [lw, lh] = measure(a.text, LABEL_PX); return { id: a.id, w: lw, h: lh, candidates: [a.p, ...(a.more ?? [])].flatMap((p) => aroundPoint(p, a.r ?? RADIUS, lw, lh)) }; }),
  });
  const labels = all.map((a) => ({ id: a.id, text: a.text, color: a.color, ...placed[a.id] }));
  const captions = charts.map((c, k) => ({ id: `title${k}`, text: specs[k].title, left: c.plot.x, cy: c.plot.y - 14 }));
  return { w, h, charts, strokes, dots, labels, captions };
}

/** The number under a pixel, in the chart the reader's point is in. @param {Mode} mode @param {ReturnType<typeof scene>} sc @param {Pt} at */
export function xAt(mode, sc, [x]) {
  const f = sc.charts[0];
  return CHARTS[mode][0].x[0] + (x - f.plot.x) / f.kx;
}
