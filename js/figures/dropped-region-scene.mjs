// ABOUTME: A region of squares in the complex plane, chosen by the reader, for counterexamples.html: does a function with
// ABOUTME: poles have an antiderivative there? The integrals round its holes decide it. Goals, readout, picture.
// @ts-check
//
// No DOM and no library; the live figure is dropped-region.mjs. Unit tests:
// scripts/test-dropped-condition.mjs. The region is the interior of the union
// of the chosen squares, so two squares that share only a corner are not
// joined, and two missing squares that share a corner belong to one hole.

/** @typedef {'region'} Mode */
/** @typedef {{ goal: number, on: boolean[] }} State  the squares, row by row */

export const COLS = 5, ROWS = 3;
/** The residue at the centre of a square: 1/z has its pole in square 6, and 1/(z - 2) in square 8. @type {Record<number, number>[]} */
const RESIDUES = [{ 6: 1 }, { 6: 1 }, { 6: 1, 8: -1 }];
/** @param {State} s @param {number} k */
export const isPole = (s, k) => k in RESIDUES[s.goal];

/** Groups the squares in `ks` that are joined by sides, or also by corners. @param {number[]} ks @param {boolean} corners @returns {number[][]} */
function parts(ks, corners) {
  const left = new Set(ks), out = [];
  for (const k of ks) {
    if (!left.delete(k)) continue;
    const part = [k];
    for (const j of part) for (const i of [...left]) {
      const dx = Math.abs((i % COLS) - (j % COLS)), dy = Math.abs(Math.floor(i / COLS) - Math.floor(j / COLS));
      if (dx + dy === 1 || (corners && dx === 1 && dy === 1)) { left.delete(i); part.push(i); }
    }
    out.push(part.sort((a, b) => a - b));
  }
  return out;
}
const chosen = (/** @type {State} */ s) => s.on.flatMap((v, k) => (v ? [k] : []));
/** @param {State} s */
export const connected = (s) => parts(chosen(s), false).length === 1;
/** The holes: groups of missing squares that do not reach the edge of the board. @param {State} s */
export const holes = (s) => parts(s.on.flatMap((v, k) => (v ? [] : [k])), true).filter((p) => p.every((k) => k % COLS > 0 && k % COLS < COLS - 1 && k >= COLS && k < COLS * (ROWS - 1)));
/** The integral once round a hole, in units of 2πi. @param {State} s @param {number[]} hole */
export const around = (s, hole) => hole.reduce((t, k) => t + (RESIDUES[s.goal][k] ?? 0), 0);
/** On a connected region f has an antiderivative exactly when all integrals round holes are 0. @param {State} s */
export const primitive = (s) => holes(s).every((h) => around(s, h) === 0);

/** @param {Mode} _mode @param {number} [goal] @returns {State} */
export const opening = (_mode, goal = 0) => ({ goal, on: Array.from({ length: COLS * ROWS }, (_, k) => k < 3) });
/** @param {Mode} _mode @param {State} s @param {number} k @returns {State} */
export const pressed = (_mode, s, k) => (isPole(s, k) ? s : { ...s, on: s.on.map((v, i) => (i === k ? !v : v)) });
/** @param {Mode} _mode @param {number} k @param {number} dx @param {number} dy */
export function neighbour(_mode, k, dx, dy) {
  const x = (k % COLS) + dx, y = Math.floor(k / COLS) + dy;
  return x < 0 || x >= COLS || y < 0 || y >= ROWS ? k : y * COLS + x;
}

const turns = (/** @type {number} */ v) => (v === 0 ? '0' : v === 1 ? '2πi' : '−2πi');
/** @param {Mode} _mode @param {State} s */
export function readoutTeX(_mode, s) {
  const n = chosen(s).length, h = holes(s);
  if (!connected(s)) return n ? `$${n}$ squares, but the region is not connected.` : 'No square is chosen.';
  return `A connected region of $${n}$ squares, ${h.length === 0 ? 'without a hole' : h.length === 1 ? 'with a hole' : `with $${h.length}$ holes`}. ${primitive(s) ? '$f$ has an antiderivative on it.' : '$f$ has no antiderivative on it: a loop round a hole gives an integral that is not $0$.'}`;
}
/** What a square is, for a screen reader. @param {Mode} _mode @param {State} s @param {number} k */
export const describe = (_mode, s, k) => `row ${Math.floor(k / COLS) + 1}, column ${(k % COLS) + 1}: ${isPole(s, k) ? 'a pole of f, cannot be chosen' : s.on[k] ? 'in the region' : 'not in the region'}`;

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
const joined = (/** @type {State} */ s) => (chosen(s).length ? (connected(s) ? '' : 'the region is not connected.') : 'no square is chosen.');
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  region: [
    {
      goal: '$f(z)=\\frac1z$, with its pole at the cross. Choose a connected region on which $f$ has no antiderivative.',
      check: (s) => joined(s) || !primitive(s) || '$f$ has an antiderivative on this region.',
      why: 'The function has a derivative at every point of the region. But a loop once round the pole, counterclockwise, gives $2\\pi i$, and with an antiderivative it would give $0$. The pole itself is not in the region. The hole is enough.',
      hint: 'You want a closed path in the region with the pole inside.',
    },
    {
      goal: 'Repair it for the same $f$: choose a connected region of at least $13$ squares on which $\\frac1z$ has an antiderivative.',
      check: (s) => joined(s) || (chosen(s).length < 13 ? `only $${chosen(s).length}$ squares.` : primitive(s) || '$f$ has no antiderivative on this region.'),
      why: 'One missing square opens the ring. No path can go round the pole any more, and a branch of $\\log z$ is an antiderivative.',
      hint: 'Take everything, and then make one cut.',
    },
    {
      goal: '$f(z)=\\frac1z-\\frac1{z-2}$ has two poles. Choose a connected region with a hole on which $f$ still has an antiderivative.',
      check: (s) => joined(s) || (!holes(s).length ? 'the region has no hole.' : primitive(s) || '$f$ has no antiderivative on this region.'),
      why: 'A loop round both poles gives $2\\pi i-2\\pi i=0$. An antiderivative is a branch of $\\log\\frac z{z-2}$. The theorem does not apply here, but what it says is still true.',
      hint: 'What does each pole add to the integral round a loop?',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

const W = 88, H = 62, X0 = 20, Y0 = 6;
export const sizeOf = () => /** @type {[number, number]} */ ([480, 200]);
/**
 * The shapes of the picture; with `focus` null no part is a button.
 * @param {Mode} mode @param {State} s @param {number | null} [focus]
 */
export function draw(mode, s, focus = null) {
  const out = /** @type {string[]} */ ([]), hole = holes(s), of = (/** @type {number} */ k) => hole.find((h) => h.includes(k));
  for (let k = 0; k < COLS * ROWS; k++) {
    const x = X0 + W * (k % COLS), y = Y0 + H * Math.floor(k / COLS), h = of(k), v = h ? around(s, h) : 0;
    const fill = s.on[k] ? 'color-mix(in srgb, var(--blue) 35%, var(--panel))' : h ? `color-mix(in srgb, var(--${v ? 'pink' : 'green'}) 22%, var(--panel))` : 'var(--panel)';
    const label = h && h[h.length >> 1] === k ? `<text x="${x + W / 2}" y="${y + H - 8}" text-anchor="middle" font-size="20">${turns(v)}</text>` : '';
    const cx = x + W / 2, cy = y + 24, pole = isPole(s, k) ? `<path d="M${cx - 8} ${cy - 8}L${cx + 8} ${cy + 8}M${cx - 8} ${cy + 8}L${cx + 8} ${cy - 8}" stroke="var(--pink)" stroke-width="3" fill="none"/>` : '';
    const shapes = `<rect x="${x}" y="${y}" width="${W}" height="${H}" fill="${fill}" stroke="var(--line)"/>${pole}${label}`;
    out.push(focus === null ? shapes : `<g role="button" class="mv-cell" data-cell="${k}" tabindex="${k === focus ? 0 : -1}"${isPole(s, k) ? ' aria-disabled="true"' : ` aria-pressed="${s.on[k]}"`} aria-label="${describe(mode, s, k)}">${shapes}<rect class="mv-cell-pad" x="${x + 2}" y="${y + 2}" width="${W - 4}" height="${H - 4}" rx="3"/></g>`);
  }
  return out.join('');
}
