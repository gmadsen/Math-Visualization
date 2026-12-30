// ABOUTME: The boards of the page on perfectoid spaces as data: sums with and without carrying, and repeated p-th powers of a
// ABOUTME: p-adic number, with what each press does, the goals, the readout and the SVG picture.
// @ts-check
//
// No DOM and no library: the build draws the static form with draw() and the
// live figure (digit-cells.mjs) uses the same call. Unit tests:
// scripts/test-digit-cells.mjs.

/** @typedef {'sum' | 'powers'} Mode */
/** Five digits, the one of p⁰ first. @typedef {number[]} Digits */
/** @typedef {{ a: Digits, b: Digits }} State  powers: only `a` */

export const PLACES = 5;
/** @param {Mode} mode */
export const prime = (mode) => (mode === 'sum' ? 3 : 5);

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

/** @param {Digits} d @param {number} p */
export const value = (d, p) => d.reduceRight((v, x) => v * p + x, 0);
/** @param {number} v @param {number} p @returns {Digits} */
export const digits = (v, p) => Array.from({ length: PLACES }, (_, i) => Math.floor(v / p ** i) % p);
/** The first digits of the sum in the p-adic integers. @param {Digits} a @param {Digits} b @param {number} p */
export const carried = (a, b, p) => digits((value(a, p) + value(b, p)) % p ** PLACES, p);
/** The first coefficients of the sum of two power series over the field with p elements. @param {Digits} a @param {Digits} b @param {number} p @returns {Digits} */
export const plain = (a, b, p) => a.map((x, i) => (x + b[i]) % p);
/** a, a^p, a^(p²), … as digits, as many as there are places. @param {Digits} a @param {number} p @returns {Digits[]} */
export function powers(a, p) {
  const m = p ** PLACES, up = (/** @type {number} */ v) => { let w = 1; for (let i = 0; i < p; i++) w = (w * v) % m; return w; };
  let v = value(a, p);
  return Array.from({ length: PLACES }, (_, i) => digits(i ? (v = up(v)) : v, p));
}
const same = (/** @type {Digits} */ a, /** @type {Digits} */ b) => a.join() === b.join();
/** The first place where two lists differ, or −1. @param {Digits} a @param {Digits} b */
export const firstGap = (a, b) => a.findIndex((x, i) => x !== b[i]);

// ---------------------------------------------------------------------------
// What a press does.
// ---------------------------------------------------------------------------

/** Buttons: 10 + i for the digits of a, 20 + i for those of b. @param {Mode} mode */
export const buttons = (mode) => [10, ...(mode === 'sum' ? [20] : [])].flatMap((r) => Array.from({ length: PLACES }, (_, i) => r + i));
/** @param {Mode} mode @returns {State} */
export const opening = (mode) => (mode === 'sum' ? { a: [1, 2, 0, 1, 0], b: [0, 2, 1, 0, 0] } : { a: [2, 0, 0, 0, 0], b: [] });
/** The pressed digit goes up by one, and from p − 1 back to 0. @param {Mode} mode @param {State} s @param {number} k @returns {State} */
export function pressed(mode, s, k) {
  if (!buttons(mode).includes(k)) return s;
  const row = k < 20 ? 'a' : 'b', p = prime(mode);
  return { ...s, [row]: s[row].map((x, i) => (i === k % 10 ? (x + 1) % p : x)) };
}
/** @param {Mode} mode @param {number} k @param {number} dx @param {number} dy */
export function neighbour(mode, k, dx, dy) {
  const r = Math.min(mode === 'sum' ? 2 : 1, Math.max(1, Math.floor(k / 10) + dy)), c = Math.min(PLACES - 1, Math.max(0, (k % 10) + dx));
  return 10 * r + c;
}
/** @param {Mode} _mode @param {State} _s @param {number} k */
export const settle = (_mode, _s, k) => (k < 10 ? 10 : k);
/** Room for the names beside the rows. @type {Record<Mode, number>} */
const LEFT = { sum: 132, powers: 74 };
/** @param {Mode} mode @returns {[number, number]} */
export const sizeOf = (mode) => [LEFT[mode] + 58 * PLACES + 8, mode === 'sum' ? 200 : 236];

const show = (/** @type {Digits} */ d) => d.join('\\,');
/** @param {Mode} mode @param {State} s */
export function readoutTeX(mode, s) {
  const p = prime(mode);
  if (mode === 'sum') {
    const g = firstGap(carried(s.a, s.b, p), plain(s.a, s.b, p));
    return g < 0 ? 'The two sums have the same first five digits. No carry changes them.' : `The two sums differ first at $3^{${g}}$. There a carry comes in from the place before.`;
  }
  const rows = powers(s.a, p), k = rows.findIndex((r) => same(r, rows[PLACES - 1]));
  return `$a$ begins with the digits $${show(s.a)}$. ${k ? `From $a^{${p ** k}}$ on, the first five digits stay the same` : 'Its first five digits do not change at all'}: $${show(rows[PLACES - 1])}$.`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  sum: [
    {
      goal: 'Make the two sums the same, but use no digit $0$ in $a$ and $b$.',
      check: ({ a, b }) => ([...a, ...b].includes(0) ? 'there is a digit $0$.' : firstGap(carried(a, b, 3), plain(a, b, 3)) < 0 || 'the sums are different.'),
      why: 'The first four digits must all be $1$, because $1+2$ already gives a carry. As long as nothing is carried, the two worlds look the same.',
      hint: 'When does nothing need to be carried?',
    },
    {
      goal: 'Let the two sums differ for the first time at the place $3^4$.',
      check: ({ a, b }) => { const g = firstGap(carried(a, b, 3), plain(a, b, 3)); return g === 4 || (g < 0 ? 'the sums are the same.' : `they differ already at $3^{${g}}$.`); },
      why: 'The first carry comes from the place $3^3$. Then the two sums agree modulo $3^4$. In this sense the difference is small.',
      hint: 'Where must the first carry happen?',
    },
    {
      goal: 'Let the two sums differ at the place $3^0$.',
      impossible: true,
      check: () => 'their first digits are the same.',
      why: 'Nothing can be carried into the first place. So modulo $3$ the two worlds are always the same. This is the door between them.',
    },
  ],
  powers: [
    {
      goal: 'Find an $a$ other than $1$ whose powers $a^5,a^{25},\\dots$ come closer and closer to $1$.',
      check: ({ a }) => (same(a, [1, 0, 0, 0, 0]) ? 'this is $1$ itself.' : same(powers(a, 5)[4], [1, 0, 0, 0, 0]) || `the last row is $${show(powers(a, 5)[4])}$.`),
      why: 'Every $a$ with the first digit $1$ does this. If $a-1$ is divisible by $5$, then $a^5-1$ is divisible by $25$, and so on. Each power gives one more digit.',
      hint: 'The first digit never changes.',
    },
    {
      goal: 'Find an $a$ other than $0$ and $1$ whose first five digits do not change when we take the fifth power.',
      check: ({ a }) => { const r = powers(a, 5); return same(a, [0, 0, 0, 0, 0]) || same(a, [1, 0, 0, 0, 0]) ? 'this is $0$ or $1$.' : same(r[0], r[1]) || 'the second row is different from the first.'; },
      why: 'Such numbers satisfy $a^5=a$. There are five of them in $\\mathbb Z_5$, one for each first digit. For the first digit $4$ it is $-1$, with all digits $4$.',
      hint: 'Copy the last row into the first one.',
    },
    {
      goal: 'Let $a$ have the first digit $2$. Choose the other digits so that the last row does not begin with $2\\,1\\,2$.',
      impossible: true,
      check: ({ a }) => (a[0] !== 2 ? 'the first digit is not $2$.' : `the last row is $${show(powers(a, 5)[4])}$.`),
      why: 'The limit depends only on the first digit, that is, on $a$ modulo $5$. The other digits are forgotten. This is what makes tilting work.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

const UP = ['⁰', '¹', '²', '³', '⁴'];
/** The shapes of the picture; with `focus` null (the static form) no part is a button. @param {Mode} mode @param {State} s @param {number | null} [focus] */
export function draw(mode, s, focus = null) {
  const W = 58, H = 34, left = LEFT[mode], p = prime(mode), out = /** @type {string[]} */ ([]);
  const text = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ t, fill = 'var(--ink)', anchor = 'middle') => `<text x="${x}" y="${y}" font-size="18" text-anchor="${anchor}" dominant-baseline="central" fill="${fill}">${t}</text>`;
  const row = (/** @type {number} */ y, /** @type {string} */ name, /** @type {Digits} */ d, /** @type {(i: number) => string} */ paint, /** @type {number | null} */ first) => {
    out.push(text(left - 16, y + H / 2, name, 'var(--ink)', 'end'));
    d.forEach((x, i) => {
      const box = `x="${left + W * i + 2}" y="${y + 2}" width="${W - 4}" height="${H - 4}" rx="5"`, k = (first ?? 0) + i;
      const shape = `<rect ${box} fill="${paint(i)}" stroke="${first === null ? 'var(--line)' : 'var(--yellow)'}" stroke-width="${first === null ? 1.5 : 2}"/>${text(left + W * (i + 0.5), y + H / 2 + 1, `${x}`)}`;
      out.push(first === null || focus === null ? shape : `<g role="button" class="mv-cell" data-cell="${k}" tabindex="${k === focus ? 0 : -1}" aria-label="digit ${i + 1} of ${name}: ${x}">${shape}<rect ${box} class="mv-cell-pad"/></g>`);
    });
  };
  const wash = (/** @type {string} */ c) => `color-mix(in srgb, var(--${c}) 24%, var(--panel))`, none = () => 'var(--panel)';
  for (let i = 0; i < PLACES; i++) out.push(text(left + W * (i + 0.5), 14, `${p}${UP[i]}`, 'var(--mute)'));
  if (mode === 'sum') {
    const x = carried(s.a, s.b, p), y = plain(s.a, s.b, p), off = (/** @type {number} */ i) => (x[i] !== y[i] ? wash('pink') : wash('green'));
    row(30, 'a', s.a, none, 10); row(68, 'b', s.b, none, 20);
    out.push(`<path d="M${left} 112H${left + W * PLACES}" stroke="var(--mute)" stroke-width="1.5"/>`);
    row(122, 'with carrying', x, off, null); row(160, 'without', y, off, null);
  } else {
    const rows = powers(s.a, p), last = rows[PLACES - 1];
    rows.forEach((d, m) => { const g = firstGap(d, last); row(30 + 42 * m, m ? `a${['', '⁵', '²⁵', '¹²⁵', '⁶²⁵'][m]}` : 'a', d, (i) => (g < 0 || i < g ? wash('green') : 'var(--panel)'), m ? null : 10); });
  }
  return out.join('');
}
