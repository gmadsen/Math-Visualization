// ABOUTME: The boards of the compressed sensing page as data: three modes (weigh, kernel, freq) with the measurement each
// ABOUTME: describes, what it can tell apart, the goals, the readout and the SVG picture.
// @ts-check
//
// No DOM and no library: the build draws the static form with draw() and the
// live figure (sparse-cells.mjs) uses the same call. Unit tests:
// scripts/test-sparse-cells.mjs.

/** @typedef {'weigh' | 'kernel' | 'freq'} Mode */
/**
 * @typedef {object} State
 * @property {number[]} on  weigh: 21 entries 0 or 1, row by row; freq: 12 entries, which frequencies are measured
 * @property {number[]} h  kernel: the sizes of the five entries of the vector that spans the kernel
 */

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

export const WEIGHINGS = 3, COINS = 7;
/** The column of a coin: in which weighings it takes part. @param {number[]} on @param {number} c */
export const column = (on, c) => Array.from({ length: WEIGHINGS }, (_, r) => on[r * COINS + c]);
/** The coins that cannot be told from another one, or that no weighing contains. @param {number[]} on */
export function confused(on) {
  const cols = Array.from({ length: COINS }, (_, c) => column(on, c).join(''));
  return cols.flatMap((x, c) => (!x.includes('1') || cols.some((y, d) => d !== c && y === x) ? [c] : []));
}

/** The sum of the k largest entries and the sum of the others. @param {number[]} h @param {number} k @returns {[number, number]} */
export function split(h, k) {
  const s = [...h].sort((a, b) => b - a), sum = (/** @type {number[]} */ v) => v.reduce((a, b) => a + b, 0);
  return [sum(s.slice(0, k)), sum(s.slice(k))];
}

export const N = 12;
const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { while (b) [a, b] = [b, a % b]; return a; };
/** The measured frequencies. @param {number[]} on */
export const chosen = (on) => on.flatMap((v, w) => (v ? [w] : []));
/**
 * Two places s, t look the same if a spike of unknown height at s gives the
 * same data as one at t: ω(s − t) is the same modulo N for all measured ω.
 * This happens exactly when s and t differ by a multiple of the number returned.
 * @param {number[]} on
 */
export function period(on) { const w = chosen(on); return N / w.reduce((g, x) => gcd(g, Math.abs(x - w[0])), N); }

// ---------------------------------------------------------------------------
// The modes.
// ---------------------------------------------------------------------------

/** @param {Mode} mode @returns {State} */
export const opening = (mode) => ({ on: mode === 'freq' ? Array.from({ length: N }, (_, w) => (w === 0 || w === 6 ? 1 : 0)) : Array.from({ length: WEIGHINGS * COINS }, (_, i) => ([0, 1, 2, 9, 10, 18, 19].includes(i) ? 1 : 0)), h: [5, 1, 0, 1, 1] });
/** @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => (mode === 'weigh' ? [480, 218] : mode === 'kernel' ? [480, 214] : [480, 190]);
const COLS = { weigh: COINS, kernel: 5, freq: N };
/** @param {Mode} mode */
export const buttons = (mode) => (mode === 'weigh' ? WEIGHINGS * COINS : COLS[mode]);
export const TOP = 5;
/** The state after button k. @param {Mode} mode @param {State} s @param {number} k @returns {State} */
export const pressed = (mode, s, k) => (mode === 'kernel' ? { ...s, h: s.h.map((v, i) => (i === k ? (v + 1) % (TOP + 1) : v)) } : { ...s, on: s.on.map((v, i) => (i === k ? 1 - v : v)) });
/** The button next to k in a direction, or k itself at the end. @param {Mode} mode @param {number} k @param {number} dx @param {number} dy */
export function neighbour(mode, k, dx, dy) {
  const cols = COLS[mode], rows = buttons(mode) / cols;
  return Math.min(cols - 1, Math.max(0, (k % cols) + dx)) + cols * Math.min(rows - 1, Math.max(0, Math.floor(k / cols) + dy));
}

/** @param {number[]} xs  numbers from 0 @param {number} [from] */
const list = (xs, from = 1) => xs.map((x) => `$${x + from}$`).join(', ');
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  if (mode === 'weigh') { const c = confused(s.on); return c.length ? `Not identified if fake: coin${c.length > 1 ? 's' : ''} ${list(c)}.` : 'Every coin gives results of its own.'; }
  if (mode === 'kernel') return s.h.every((v) => v === 0) ? 'All entries are $0$. But $h$ must not be $0$, because it spans the kernel.' : [1, 2].map((k) => { const [a, b] = split(s.h, k); return `$k=${k}$: largest $${a}$, others $${b}$${a < b ? ', recovered' : ', not always recovered'}`; }).join('. ') + '.';
  const w = chosen(s.on), p = period(s.on);
  return `Measured: ${w.length ? list(w, 0) : 'nothing'}. ${p === N ? 'Every place of the spike gives data of its own.' : p === 1 ? 'All places give the same data, up to the unknown height.' : `Places that differ by a multiple of $${p}$ look the same.`}`;
}
/** What a button is, for a screen reader. @param {Mode} mode @param {State} s @param {number} k */
export function describe(mode, s, k) {
  if (mode === 'weigh') return `coin ${(k % COINS) + 1} in weighing ${Math.floor(k / COINS) + 1}: ${s.on[k] ? 'yes' : 'no'}; press to change it`;
  if (mode === 'kernel') return `entry ${k + 1} of the kernel vector has size ${s.h[k]}; press to raise it, after ${TOP} it starts again at 0`;
  return `frequency ${k}, ${s.on[k] ? 'measured' : 'not measured'}; press to change it`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @param {number} k @param {string} why @param {Partial<Goal>} [more] @returns {Goal} */
const spread = (k, why, more = {}) => ({
  goal: k === 1 ? 'Choose $h$ so that every $x$ with one entry different from $0$ is recovered.' : `Choose $h$ so that every $x$ with $${k}$ entries different from $0$ is recovered.`,
  check: ({ h }) => { const [a, b] = split(h, k); return h.every((v) => v === 0) ? '$h$ must not be $0$.' : a < b || (k === 1 ? `the largest entry is $${a}$, and the others add up to $${b}$.` : `the $${k}$ largest entries add up to $${a}$, the others to $${b}$.`); },
  why, ...more,
});
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  weigh: [
    {
      goal: 'Choose the weighings so that you can name the fake coin, whichever of the $7$ it is.',
      check: ({ on }) => { const c = confused(on); return c.length === 0 || `coins ${list(c)} are not identified.`; },
      why: 'The seven columns are the seven ways to take part in at least one of three weighings. The weights that differ from the normal value show the column of the fake coin, and their size shows how much it is off.',
      hint: 'No two coins may take part in the same weighings, and every coin must take part in one.',
    },
    {
      goal: 'Leave weighing $3$ empty and still tell coins $1$, $2$ and $3$ apart.',
      check: ({ on }) => { const c = confused(on.map((v, i) => (i % COINS < 3 ? v : 0))).filter((x) => x < 3); return on.slice(2 * COINS).some(Boolean) ? 'weighing $3$ is not empty.' : c.length === 0 || `among them, not identified: ${list(c)}.`; },
      why: 'Two weighings give three columns that are not zero. A fourth coin would need a third weighing.',
      hint: 'Which columns can two weighings give?',
    },
    {
      goal: 'Choose the weighings so that you can also name two fake coins that are off by unknown amounts.',
      impossible: true,
      check: () => 'the columns of coins $1$ to $4$ have three entries each, so they are linearly dependent.',
      why: 'If four columns are dependent, a combination of two of them equals a combination of the other two. So two pairs of fake coins give the same weights. Three weighings are too few: section 1 shows that you need at least four.',
    },
  ],
  kernel: [
    spread(1, 'No single entry of $h$ outweighs the rest. So no $x$ with one entry can be changed along $h$ without making the $\\ell^1$ norm larger.', { hint: 'The entry that is too large will do as it is, if the others grow.' }),
    spread(2, 'The entries of $h$ must be spread evenly. A kernel vector with a few large entries is dangerous, because it looks nearly sparse itself.', { hint: 'Make all entries about equally large.' }),
    spread(3, 'The three largest of five entries always add up to at least as much as the other two.', { impossible: true }),
  ],
  freq: [
    {
      goal: 'Choose exactly two frequencies so that every place of the spike gives data of its own.',
      check: ({ on }) => { const n = chosen(on).length, p = period(on); return n !== 2 ? `$${n}$ frequencies are measured.` : p === N || (p === 1 ? 'all places look the same.' : `places that differ by $${p}$ look the same.`); },
      why: 'Two frequencies with difference $d$ tell the places apart when $d$ has no common factor with $12$. Neighbouring frequencies always do.',
      hint: 'Look at the difference of the two frequencies.',
    },
    {
      goal: 'Choose at least four frequencies for which two places still look the same.',
      check: ({ on }) => { const n = chosen(on).length; return n < 4 ? `$${n}$ frequencies are measured.` : period(on) < N || 'all places are told apart.'; },
      why: 'A regular pattern repeats its own mistake. If all differences are multiples of $3$, places that differ by $4$ or $8$ look the same, however strong the spike is. With frequencies at random this hardly happens.',
      hint: 'Take a regular pattern.',
    },
    {
      goal: 'Choose exactly one frequency so that every place of the spike gives data of its own.',
      impossible: true,
      check: ({ on }) => (chosen(on).length !== 1 ? `$${chosen(on).length}$ frequencies are measured.` : 'one number cannot give both the place and the height.'),
      why: 'One complex number $c\\,e^{-2\\pi i\\omega s/12}$ fits every place $s$, with a suitable complex height $c$. For $k$ spikes one needs at least $2k$ frequencies.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

/** @param {number} x @param {number} y @param {string} t @param {string} [more] */
const text = (x, y, t, more = '') => `<text x="${x}" y="${y}" font-size="15"${more}>${t}</text>`;
const MID = ' text-anchor="middle"', SOFT = ' fill="var(--mute)"';
/** @param {number} x @param {number} y @param {number} w @param {number} h @param {string} fill @param {string} [line] */
const rect = (x, y, w, h, fill, line = 'var(--line)') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${fill}" stroke="${line}"/>`;
const wash = (/** @type {string} */ c) => `color-mix(in srgb, var(--${c}) 28%, var(--panel))`;

/**
 * The shapes of the picture; with `focus` null (the static form) no part is a button.
 * @param {Mode} mode @param {State} s @param {number | null} [focus]
 */
export function draw(mode, s, focus = null) {
  const out = /** @type {string[]} */ ([]);
  /** @param {number} k @param {string} shapes @param {[number, number, number, number]} box */
  const cell = (k, shapes, [x, y, w, h]) => out.push(focus === null ? shapes : `<g role="button" class="mv-cell" data-cell="${k}" tabindex="${k === focus ? 0 : -1}" aria-label="${describe(mode, s, k)}">${shapes}<rect class="mv-cell-pad" x="${x}" y="${y}" width="${w}" height="${h}" rx="4"/></g>`);
  if (mode === 'weigh') {
    const X = 106, W = 52, H = 44, bad = new Set(confused(s.on));
    for (let c = 0; c < COINS; c++) {
      const x = X + W * c + (W - 4) / 2;
      out.push(text(x, 16, String(c + 1), MID + SOFT));
      out.push(rect(X + W * c, 166, W - 4, 26, bad.has(c) ? wash('pink') : wash('green')), text(x, 184, bad.has(c) ? '?' : '✓', MID));
    }
    out.push(text(2, 16, 'coin', SOFT), text(2, 184, 'identified'), text(X, 212, 'pink: never weighed, or the same results as another coin', SOFT));
    for (let r = 0; r < WEIGHINGS; r++) {
      out.push(text(2, 26 + H * r + 26, `weighing ${r + 1}`));
      for (let c = 0; c < COINS; c++) { const k = r * COINS + c, x = X + W * c, y = 26 + H * r; cell(k, rect(x, y, W - 4, H - 4, s.on[k] ? wash('yellow') : 'var(--panel)', s.on[k] ? 'var(--yellow)' : 'var(--line)') + text(x + (W - 4) / 2, y + 26, String(s.on[k]), MID + (s.on[k] ? '' : SOFT)), [x, y, W - 4, H - 4]); }
    }
  } else if (mode === 'kernel') {
    const X = 60, W = 74, H = 26, base = 160, order = s.h.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 2).map((p) => p[1]);
    out.push(`<line x1="${X - 6}" y1="${base}" x2="${X + W * 5}" y2="${base}" stroke="var(--mute)"/>`);
    s.h.forEach((v, i) => {
      const x = X + W * i, big = order.includes(i) && v > 0, hue = big ? 'pink' : 'blue';
      cell(i, `<rect x="${x + 8}" y="${base - H * v}" width="${W - 24}" height="${H * v}" fill="${wash(hue)}" stroke="var(--${hue})" stroke-width="${v ? 1.5 : 0}"/>` + text(x + W / 2 - 4, base + 20, `|h${'₁₂₃₄₅'[i]}| = ${v}`, MID), [x, base - H * TOP - 2, W - 8, H * TOP + 28]);
    });
    out.push(text(X, 208, 'pink: the two largest entries', SOFT));
  } else {
    const X = 2, W = 39.8, p = period(s.on), hues = ['yellow', 'blue', 'green', 'pink', 'violet', 'orange'];
    out.push(text(2, 16, 'frequency: press to measure it', SOFT), text(2, 106, 'place of the spike', SOFT));
    for (let k = 0; k < N; k++) {
      const x = X + W * k, y = 26;
      cell(k, rect(x, y, W - 4, 44, s.on[k] ? wash('yellow') : 'var(--panel)', s.on[k] ? 'var(--yellow)' : 'var(--line)') + text(+(x + (W - 4) / 2).toFixed(1), y + 28, String(k), MID + (s.on[k] ? '' : SOFT)), [x, y, W - 4, 44]);
      out.push(rect(x, 116, W - 4, 36, p === N ? 'var(--panel)' : wash(hues[k % p])), text(+(x + (W - 4) / 2).toFixed(1), 140, String(k), MID));
    }
    out.push(text(2, 178, p === N ? 'no two places look the same' : 'places of the same colour look the same', SOFT));
  }
  return out.join('');
}
