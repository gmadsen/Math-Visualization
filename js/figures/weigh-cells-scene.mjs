// ABOUTME: The board of the page on linear models as data: a plan for four weighings of three objects and the error it leaves for
// ABOUTME: each object, with what each press does, the goals, the readout and the SVG picture.
// @ts-check
//
// No DOM and no library: the build draws the static form with draw() and the
// live figure (weigh-cells.mjs) uses the same call. Unit tests:
// scripts/test-weigh-cells.mjs.

/** @typedef {'plan'} Mode */
/** The twelve cells row by row: 1 left pan, -1 right pan, 0 not on the scales. @typedef {{ v: number[] }} State */

export const ROWS = 4, COLS = 3;

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The variances of the three estimates in units of σ², the diagonal of (XᵀX)⁻¹, or null if the plan does not determine the weights. @param {State} s @returns {number[] | null} */
export function variances({ v }) {
  const N = [0, 1, 2], G = N.map((i) => N.map((j) => { let t = 0; for (let r = 0; r < ROWS; r++) t += v[COLS * r + i] * v[COLS * r + j]; return t; }));
  const minor = (/** @type {number} */ i) => { const [p, q] = N.filter((k) => k !== i); return G[p][p] * G[q][q] - G[p][q] ** 2; };
  const det = G[0][0] * minor(0) - G[0][1] * (G[0][1] * G[2][2] - G[1][2] * G[0][2]) + G[0][2] * (G[0][1] * G[1][2] - G[1][1] * G[0][2]);
  return det === 0 ? null : N.map((i) => minor(i) / det);
}
const num = (/** @type {number} */ x) => String(+x.toFixed(3));

// ---------------------------------------------------------------------------
// What a press does.
// ---------------------------------------------------------------------------

/** Buttons: 10(r+1)+c for the cell in row r and column c. @param {Mode} _mode */
export const buttons = (_mode) => [0, 1, 2, 3].flatMap((r) => [0, 1, 2].map((c) => 10 * (r + 1) + c));
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ v: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] });
const place = (/** @type {number} */ k) => COLS * (Math.floor(k / 10) - 1) + (k % 10);
/** @param {Mode} mode @param {State} s @param {number} k @returns {State} */
export const pressed = (mode, s, k) => (buttons(mode).includes(k) ? { v: s.v.map((x, i) => (i !== place(k) ? x : x === 0 ? 1 : x === 1 ? -1 : 0)) } : s);
/** @param {Mode} _mode @param {number} k @param {number} dx @param {number} dy */
export const neighbour = (_mode, k, dx, dy) => 10 * Math.min(ROWS, Math.max(1, Math.floor(k / 10) + dy)) + Math.min(COLS - 1, Math.max(0, (k % 10) + dx));
/** @param {Mode} _mode @param {State} _s @param {number} k */
export const settle = (_mode, _s, k) => (k < 10 ? 10 : k);
/** @param {Mode} _mode @returns {[number, number]} */
export const sizeOf = (_mode) => [330, 330];

/** @param {Mode} _mode @param {State} s */
export function readoutTeX(_mode, s) {
  const q = variances(s);
  return q ? `Variances: $${q.map(num).join(',\\ ')}$ times $\\sigma^2$.` : 'This plan does not determine all three weights.';
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
const worst = (/** @type {number[]} */ q) => `the largest variance is $${num(Math.max(...q))}\\,\\sigma^2$.`;
const NONE = 'this plan does not determine all three weights.';
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  plan: [
    {
      goal: 'Use only the left pan, and bring all three variances below $0.75\\,\\sigma^2$.',
      check: (s) => { const q = variances(s); return s.v.includes(-1) ? 'something lies in the right pan.' : !q ? NONE : Math.max(...q) < 0.75 - 1e-9 || worst(q); },
      why: 'Objects weighed together share one error, but each object is now weighed several times.',
      hint: 'Weigh the objects in pairs, and use the fourth weighing as well.',
    },
    {
      goal: 'Use both pans, and bring all three variances down to $0.25\\,\\sigma^2$.',
      check: (s) => { const q = variances(s); return !q ? NONE : Math.max(...q) < 0.25 + 1e-9 || worst(q); },
      why: 'Each object is in all four weighings, and for each two objects the products of their signs add up to $0$. So each weight is as exact as the mean of four weighings of this object alone.',
      hint: 'Fill every cell. Two objects should be in the same pan exactly twice.',
    },
    {
      goal: 'Bring one of the variances below $0.25\\,\\sigma^2$.',
      impossible: true,
      check: (s) => { const q = variances(s); return !q ? NONE : Math.min(...q) < 0.25 - 1e-9 || `the smallest variance is $${num(Math.min(...q))}\\,\\sigma^2$.`; },
      why: 'Even if the other two weights were known, four weighings of one object would give the variance $\\sigma^2/4$. Not knowing the others cannot help.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

/** The shapes of the picture; with `focus` null (the static form) no part is a button. @param {Mode} _mode @param {State} s @param {number | null} [focus] */
export function draw(_mode, s, focus = null) {
  const out = /** @type {string[]} */ ([]), q = variances(s), X = (/** @type {number} */ c) => 84 + 74 * c, Y = (/** @type {number} */ r) => 34 + 62 * r;
  const text = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ t, /** @type {string} */ hue, px = 16) => `<text x="${x}" y="${y}" font-size="${px}" text-anchor="middle" dominant-baseline="central" fill="var(--${hue})">${t}</text>`;
  s.v.forEach((v, i) => {
    const r = Math.floor(i / COLS), c = i % COLS, k = 10 * (r + 1) + c, box = `x="${X(c)}" y="${Y(r)}" width="70" height="56" rx="6"`;
    const inside = `<rect ${box} fill="${v ? `var(--${v > 0 ? 'green' : 'violet'})` : 'var(--panel)'}" stroke="var(--line)" stroke-width="1.5"/>${v ? text(X(c) + 35, Y(r) + 28, v > 0 ? 'left' : 'right', 'on-accent') : ''}`;
    out.push(focus === null ? inside : `<g role="button" class="mv-cell" data-cell="${k}" tabindex="${k === focus ? 0 : -1}" aria-label="weighing ${r + 1}, object ${'ABC'[c]}: ${v === 0 ? 'not on the scales' : v > 0 ? 'left pan' : 'right pan'}">${inside}<rect ${box} class="mv-cell-pad"/></g>`);
  });
  for (let c = 0; c < COLS; c++) out.push(text(X(c) + 35, 17, 'ABC'[c], 'ink'), text(X(c) + 35, 304, q ? num(q[c]) : '?', q ? 'yellow' : 'pink', 18));
  for (let r = 0; r < ROWS; r++) out.push(text(56, Y(r) + 28, String(r + 1), 'mute'));
  out.push(text(42, 304, 'variance', 'mute', 14));
  return out.join('');
}
