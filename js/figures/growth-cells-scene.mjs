// ABOUTME: The board of the stochastic PDE page as data: a surface of slopes up and down that grows when a block falls into a
// ABOUTME: valley, with what each press does, the goals, the readout and the SVG picture.
// @ts-check
//
// No DOM and no library: the build draws the static form with draw() and the
// live figure (growth-cells.mjs) uses the same call. Unit tests:
// scripts/test-growth-cells.mjs.

/** @typedef {'corner'} Mode */
/** @typedef {{ up: boolean[], blocks: number }} State  `up`: for each step from left to right, whether the surface rises */

export const STEPS = 10;
/** The surface begins as one deep valley. @param {Mode} [_mode] @returns {State} */
export const opening = (_mode) => ({ up: Array.from({ length: STEPS }, (_, i) => i >= STEPS / 2), blocks: 0 });
/** The heights at the points 0, …, STEPS, with both ends at 0. @param {State} s */
export const heights = ({ up }) => up.reduce((h, u) => [...h, h[h.length - 1] + (u ? 1 : -1)], [0]);
/** By how many blocks the middle has risen. @param {State} s */
export const middle = (s) => (heights(s)[STEPS / 2] + STEPS / 2) / 2;
/** The valleys, where a block fits: the points with a slope down before and a slope up after. @param {Mode} _mode @param {State} s */
export const buttons = (_mode, { up }) => up.flatMap((u, i) => (i && u && !up[i - 1] ? [i] : []));
/** The state after a block has fallen into the valley at point k. @param {Mode} mode @param {State} s @param {number} k @returns {State} */
export const pressed = (mode, s, k) => (buttons(mode, s).includes(k) ? { up: s.up.map((u, i) => (i === k - 1 ? true : i === k ? false : u)), blocks: s.blocks + 1 } : s);
/** The valley next to k in a direction, or k itself at the end. @param {Mode} mode @param {number} k @param {number} dx @param {number} dy @param {State} s */
export function neighbour(mode, k, dx, dy, s) {
  const list = buttons(mode, s), i = list.indexOf(k) + dx + dy;
  return list[Math.min(list.length - 1, Math.max(0, i))];
}
/** @param {Mode} mode @param {State} s @param {number} k */
export const settle = (mode, s, k) => { const list = buttons(mode, s); return list.includes(k) ? k : [...list].sort((a, b) => Math.abs(a - k) - Math.abs(b - k))[0] ?? -1; };
/** @returns {[number, number]} */
export const sizeOf = () => [480, 320];

const some = (/** @type {number} */ n, /** @type {string} */ word) => `$${n}$ ${word}${n === 1 ? '' : 's'}`;
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  const v = buttons(mode, s).length, m = middle(s);
  return `${some(s.blocks, 'block')} so far. The middle has risen by ${some(m, 'block')}. ${v ? `A block can fall into ${some(v, 'valley')}.` : 'There is no valley left.'}`;
}
/** @param {number} k */
export const describe = (k) => `valley at place ${k}; press to drop a block into it`;

const range = (/** @type {State} */ s) => Math.max(...heights(s)) - Math.min(...heights(s));
/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  corner: [
    {
      goal: 'Raise the middle by $3$ blocks, and use as few blocks as possible.',
      check: (s) => (middle(s) < 3 ? `it has risen by ${some(middle(s), 'block')}.` : s.blocks === 9 || `you have used $${s.blocks}$ blocks, and fewer are enough.`),
      why: 'To raise the middle by $k$ blocks one needs a square of $k\\times k$ blocks under it. A block needs its neighbours below: no place can grow alone.',
      hint: 'Which blocks must lie under the third one in the middle? Reset if you have used too many.',
    },
    {
      goal: 'Make the surface as even as it can be: no two heights may differ by more than $1$. Use as few blocks as possible.',
      check: (s) => (range(s) > 1 ? `the heights differ by up to $${range(s)}$.` : s.blocks === 10 || `you have used $${s.blocks}$ blocks, and fewer are enough.`),
      why: 'The valley was filled from the bottom, with $1$ place for a block, then $2$, $3$ and $4$. Many different orders lead to the same surface.',
      hint: 'Both ends stay where they are. Fill the valley, but build no hill.',
    },
    {
      goal: 'Raise the middle by $2$ blocks, with at most $3$ blocks.',
      impossible: true,
      check: (s) => (s.blocks > 3 ? `you have used $${s.blocks}$ blocks.` : `it has risen by ${some(middle(s), 'block')}.`),
      why: 'Under the second block in the middle there must be the first one and one on each side of it. That makes $4$.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

/** The shapes of the picture; with `focus` null (the static form) no part is a button. @param {Mode} mode @param {State} s @param {number | null} [focus] */
export function draw(mode, s, focus = null) {
  const U = 28, X = (/** @type {number} */ i) => 240 + U * (i - STEPS / 2), Y = (/** @type {number} */ h) => 166 - U * h, H = heights(s), first = heights(opening());
  const line = (/** @type {number[]} */ h) => h.map((v, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(v)}`).join('');
  const out = ['<text x="16" y="16" font-size="13" fill="var(--mute)">press a valley: a block falls into it</text>'];
  const block = (/** @type {number} */ i, /** @type {number} */ low, /** @type {string} */ more) => `<path d="M${X(i)} ${Y(low)}l${U} ${-U}l${-U} ${-U}l${-U} ${U}Z" ${more}/>`;
  for (let i = 1; i < STEPS; i++) for (let v = first[i]; v < H[i]; v += 2) out.push(block(i, v, 'fill="color-mix(in srgb, var(--blue) 28%, var(--panel))" stroke="var(--blue)"'));
  out.push(`<path d="${line(first)}" fill="none" stroke="var(--mute)" stroke-width="2"/>`, `<path d="${line(H)}" fill="none" stroke="var(--yellow)" stroke-width="3.5" stroke-linejoin="round"/>`);
  for (const k of buttons(mode, s)) {
    const free = block(k, H[k], 'fill="var(--panel)" fill-opacity="0" stroke="var(--mute)" stroke-dasharray="4 4"') + `<circle cx="${X(k)}" cy="${Y(H[k]) - U}" r="4" fill="var(--mute)"/>`;
    out.push(focus === null ? free : `<g role="button" class="mv-cell" data-cell="${k}" tabindex="${k === focus ? 0 : -1}" aria-label="${describe(k)}">${free}${block(k, H[k], 'class="mv-cell-pad"')}</g>`);
  }
  return out.join('');
}
