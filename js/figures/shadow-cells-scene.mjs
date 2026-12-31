// ABOUTME: The board of the page on integral transforms as data: a picture of nine cells and the sums along its rows, columns and
// ABOUTME: two diagonals, with what each press does, the goals, the readout and the SVG picture.
// @ts-check
//
// No DOM and no library: the build draws the static form with draw() and the
// live figure (shadow-cells.mjs) uses the same call. Unit tests:
// scripts/test-shadow-cells.mjs.

/** @typedef {'square'} Mode */
/** The nine cells, 0 or 1, row by row. @typedef {{ v: number[] }} State */

export const SIDE = 3;

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** The sums along rows, columns and the two long diagonals. @param {State} s */
export function shadows({ v }) {
  const N = [0, 1, 2], at = (/** @type {number} */ r, /** @type {number} */ c) => v[SIDE * r + c], sum = (/** @type {number[]} */ a) => a.reduce((x, y) => x + y, 0);
  return { rows: N.map((r) => sum(N.map((c) => at(r, c)))), cols: N.map((c) => sum(N.map((r) => at(r, c)))), down: sum(N.map((i) => at(i, i))), up: sum(N.map((i) => at(2 - i, i))) };
}
const same = (/** @type {number[]} */ a, /** @type {number[]} */ b) => a.every((x, i) => x === b[i]);

// ---------------------------------------------------------------------------
// What a press does.
// ---------------------------------------------------------------------------

/** Buttons: 10(r+1)+c for the cell in row r and column c. @param {Mode} _mode */
export const buttons = (_mode) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => 10 * (r + 1) + c));
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ v: [1, 0, 0, 0, 1, 0, 0, 0, 1] });
const place = (/** @type {number} */ k) => SIDE * (Math.floor(k / 10) - 1) + (k % 10);
/** @param {Mode} mode @param {State} s @param {number} k @returns {State} */
export const pressed = (mode, s, k) => (buttons(mode).includes(k) ? { v: s.v.map((x, i) => (i === place(k) ? 1 - x : x)) } : s);
/** @param {Mode} _mode @param {number} k @param {number} dx @param {number} dy */
export const neighbour = (_mode, k, dx, dy) => 10 * Math.min(3, Math.max(1, Math.floor(k / 10) + dy)) + Math.min(2, Math.max(0, (k % 10) + dx));
/** @param {Mode} _mode @param {State} _s @param {number} k */
export const settle = (_mode, _s, k) => (k < 10 ? 10 : k);
/** @param {Mode} _mode @returns {[number, number]} */
export const sizeOf = (_mode) => [330, 296];

/** @param {Mode} _mode @param {State} s */
export function readoutTeX(_mode, s) {
  const { rows, cols, down, up } = shadows(s);
  return `Rows: $${rows.join(',\\,')}$. Columns: $${cols.join(',\\,')}$. Diagonals: $${down}$ down, $${up}$ up.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  square: [
    {
      goal: 'Make a picture with the row sums $2,1,1$ and the column sums $1,1,2$.',
      check: (s) => { const { rows, cols } = shadows(s); return !same(rows, [2, 1, 1]) ? 'the row sums are different.' : same(cols, [1, 1, 2]) || 'the column sums are different.'; },
      why: 'You solved a small tomography problem. But was yours the only picture? There are several with these sums.',
      hint: 'Begin with two cells in the first row.',
    },
    {
      goal: 'Find a picture in which all row and column sums are $1$ and the diagonal down has the sum $0$.',
      check: (s) => { const { rows, cols, down } = shadows(s); return !same(rows, [1, 1, 1]) || !same(cols, [1, 1, 1]) ? 'not all row and column sums are $1$.' : down === 0 || `the diagonal down has the sum $${down}$.`; },
      why: 'The picture at the start has the same row and column sums, but the diagonal sum $3$. Two directions could not tell the two pictures apart. A third one could.',
      hint: 'Move every cell of the diagonal one place to the right, and the last one to the front.',
    },
    {
      goal: 'Make a picture with the row sums $2,2,2$ and the column sums $3,2,2$.',
      impossible: true,
      check: (s) => { const { rows, cols } = shadows(s); return !same(rows, [2, 2, 2]) ? 'the row sums are different.' : same(cols, [3, 2, 2]) || 'the column sums are different.'; },
      why: 'The rows add up to $6$ and the columns to $7$. But both count all cells. The shadows of a real picture must fit together.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

/** The shapes of the picture; with `focus` null (the static form) no part is a button. @param {Mode} _mode @param {State} s @param {number | null} [focus] */
export function draw(_mode, s, focus = null) {
  const out = /** @type {string[]} */ ([]), { rows, cols, down, up } = shadows(s), X = (/** @type {number} */ c) => 48 + 66 * c, Y = (/** @type {number} */ r) => 48 + 66 * r;
  const text = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ t, /** @type {string} */ hue) => `<text x="${x}" y="${y}" font-size="20" text-anchor="middle" dominant-baseline="central" fill="var(--${hue})">${t}</text>`;
  const ray = (/** @type {string} */ d, /** @type {string} */ hue) => `<path d="${d}" fill="none" stroke="var(--${hue})" stroke-width="1.6" stroke-dasharray="4 4"/>`;
  s.v.forEach((v, i) => {
    const r = Math.floor(i / 3), c = i % 3, k = 10 * (r + 1) + c, box = `x="${X(c)}" y="${Y(r)}" width="62" height="62" rx="6"`;
    const inside = `<rect ${box} fill="${v ? 'var(--yellow)' : 'var(--panel)'}" stroke="var(--line)" stroke-width="1.5"/>`;
    out.push(focus === null ? inside : `<g role="button" class="mv-cell" data-cell="${k}" tabindex="${k === focus ? 0 : -1}" aria-label="row ${r + 1}, column ${c + 1}: ${v ? 'full' : 'empty'}" aria-pressed="${!!v}">${inside}<rect ${box} class="mv-cell-pad"/></g>`);
  });
  rows.forEach((t, r) => out.push(ray(`M248,${Y(r) + 31}H272`, 'cyan'), text(288, Y(r) + 31, t, 'cyan')));
  cols.forEach((t, c) => out.push(ray(`M${X(c) + 31},248V262`, 'green'), text(X(c) + 31, 278, t, 'green')));
  out.push(ray('M248,248L266,266', 'pink'), text(280, 278, down, 'pink'), ray('M248,46L266,28', 'violet'), text(280, 18, up, 'violet'));
  return out.join('');
}
