// ABOUTME: The board of the page on special functions as data: the coefficients of a hypergeometric series for chosen numbers a, b
// ABOUTME: and c, with what each press does, the goals, the readout and the SVG picture.
// @ts-check
//
// No DOM and no library: the build draws the static form with draw() and the
// live figure (hyper-cells.mjs) uses the same call. Unit tests:
// scripts/test-hyper-cells.mjs.

/** @typedef {'gauss'} Mode */
/** Places in UPPER (a and b) and LOWER (c). @typedef {{ a: number, b: number, c: number }} State */
/** @typedef {[number, number]} Q  a fraction in lowest terms, the second number positive */

/** @type {Q[]} */ export const UPPER = [[-2, 1], [-1, 1], [1, 2], [1, 1], [2, 1]];
/** @type {Q[]} */ export const LOWER = [[1, 2], [1, 1], [3, 2], [2, 1]];
export const TERMS = 6;

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a); };
/** @param {number} p @param {number} q @returns {Q} */
const frac = (p, q) => { const g = gcd(p, q) || 1; return [p / g + 0, q / g]; };
/** The first coefficients: the next one is (a+k)(b+k)/((c+k)(k+1)) times the one before. @param {State} s @returns {Q[]} */
export function coefficients(s) {
  const [a, b, c] = [UPPER[s.a], UPPER[s.b], LOWER[s.c]], out = /** @type {Q[]} */ ([[1, 1]]);
  for (let k = 0; k + 1 < TERMS; k++) {
    const [p, q] = out[k];
    out.push(frac(p * (a[0] + k * a[1]) * (b[0] + k * b[1]) * c[1], q * a[1] * b[1] * (c[0] + k * c[1]) * (k + 1)));
  }
  return out;
}
/** The degree if the series stops, and Infinity if it does not. @param {State} s */
export const degree = (s) => Math.min(...[s.a, s.b].map((i) => (UPPER[i][0] < 0 ? -UPPER[i][0] : Infinity)));

const val = (/** @type {Q} */ [p, q]) => p / q;
/** The usual name of the function, if it has one, with a way to compute it. @param {State} s @returns {{ tex: string, f: (x: number) => number } | null} */
export function known(s) {
  const [a, b] = [val(UPPER[s.a]), val(UPPER[s.b])].sort((x, y) => x - y), c = val(LOWER[s.c]), is = (/** @type {number[]} */ ...t) => t[0] === a && t[1] === b && t[2] === c;
  if (a < 0) return null;
  if (a === c || b === c) {
    const e = a === c ? b : a;
    return { tex: e === 0.5 ? '\\tfrac1{\\sqrt{1-x}}' : e === 1 ? '\\tfrac1{1-x}' : '\\tfrac1{(1-x)^2}', f: (x) => (1 - x) ** -e };
  }
  if (is(1, 1, 2)) return { tex: '-\\tfrac1x\\log(1-x)', f: (x) => -Math.log(1 - x) / x };
  if (is(0.5, 0.5, 1.5)) return { tex: '\\tfrac{\\arcsin\\sqrt x}{\\sqrt x}', f: (x) => Math.asin(Math.sqrt(x)) / Math.sqrt(x) };
  if (is(0.5, 1, 1.5)) return { tex: '\\tfrac{\\operatorname{artanh}\\sqrt x}{\\sqrt x}', f: (x) => Math.atanh(Math.sqrt(x)) / Math.sqrt(x) };
  if (is(0.5, 0.5, 1)) return { tex: '\\tfrac2\\pi K(\\sqrt x)', f: (x) => { let p = 1, q = Math.sqrt(1 - x); for (let i = 0; i < 8; i++) [p, q] = [(p + q) / 2, Math.sqrt(p * q)]; return 1 / p; } };
  return null;
}

// ---------------------------------------------------------------------------
// What a press does.
// ---------------------------------------------------------------------------

const ROWS = /** @type {const} */ (['a', 'b', 'c']), LISTS = { a: UPPER, b: UPPER, c: LOWER };
/** Buttons: 1i for a, 2i for b, 3i for c. @param {Mode} _mode */
export const buttons = (_mode) => ROWS.flatMap((r, j) => LISTS[r].map((_, i) => 10 * (j + 1) + i));
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ a: 2, b: 3, c: 1 });
/** @param {Mode} mode @param {State} s @param {number} k @returns {State} */
export const pressed = (mode, s, k) => (buttons(mode).includes(k) ? { ...s, [ROWS[Math.floor(k / 10) - 1]]: k % 10 } : s);
/** @param {Mode} _mode @param {number} k @param {number} dx @param {number} dy */
export function neighbour(_mode, k, dx, dy) {
  const r = Math.min(3, Math.max(1, Math.floor(k / 10) + dy));
  return 10 * r + Math.min(LISTS[ROWS[r - 1]].length - 1, Math.max(0, (k % 10) + dx));
}
/** @param {Mode} _mode @param {State} s @param {number} k */
export const settle = (_mode, s, k) => (k < 10 ? 10 + s.a : k);
/** @param {Mode} _mode @returns {[number, number]} */
export const sizeOf = (_mode) => [400, 316];

const plain = (/** @type {Q} */ [p, q]) => `${p < 0 ? '−' : ''}${Math.abs(p)}${q === 1 ? '' : `/${q}`}`;
const tex = (/** @type {Q} */ [p, q]) => (q === 1 ? `${p}` : `${p < 0 ? '-' : ''}\\tfrac{${Math.abs(p)}}{${q}}`);
/** @param {Mode} _mode @param {State} s */
export function readoutTeX(_mode, s) {
  const d = degree(s), k = known(s), head = `$a=${tex(UPPER[s.a])}$, $b=${tex(UPPER[s.b])}$, $c=${tex(LOWER[s.c])}$: `;
  return head + (d < Infinity ? `the series stops. It is a polynomial of degree $${d}$.` : k ? `the series never stops. For $0\\lt x\\lt1$ its sum is $${k.tex}$.` : 'the series never stops.');
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  gauss: [
    {
      goal: 'Find the series $1+\\tfrac x2+\\tfrac{x^2}3+\\tfrac{x^3}4+\\cdots$',
      check: (s) => coefficients(s).every(([p, q], k) => p === 1 && q === k + 1) || 'the coefficients are different.',
      why: 'With $a=b=1$ and $c=2$ the factor is $\\tfrac{(1+k)^2}{(2+k)(1+k)}=\\tfrac{k+1}{k+2}$. The sum is $-\\tfrac1x\\log(1-x)$.',
      hint: 'We need $\\tfrac{ab}c=\\tfrac12$ for the first factor.',
    },
    {
      goal: 'Find a polynomial of degree $2$.',
      check: (s) => { const d = degree(s); return d === 2 || (d === Infinity ? 'this series never stops.' : `this one has the degree $${d}$.`); },
      why: 'If $a=-2$, the factor $a+k$ is $0$ at $k=2$, and everything after $x^2$ is $0$. But $b=-1$ would stop the series before.',
      hint: 'When does the factor $(a+k)(b+k)$ become $0$?',
    },
    {
      goal: 'Find a series that stops although $a$ and $b$ are positive.',
      impossible: true,
      check: (s) => (UPPER[s.a][0] < 0 || UPPER[s.b][0] < 0 ? '$a$ or $b$ is negative.' : 'it never stops.'),
      why: 'Then all factors $\\tfrac{(a+k)(b+k)}{(c+k)(k+1)}$ are positive, and no coefficient is $0$.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

/** The shapes of the picture; with `focus` null (the static form) no part is a button. @param {Mode} mode @param {State} s @param {number | null} [focus] */
export function draw(mode, s, focus = null) {
  const out = /** @type {string[]} */ ([]), hue = { a: 'yellow', b: 'yellow', c: 'violet' };
  const text = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ t, fill = 'var(--ink)') => `<text x="${x}" y="${y}" font-size="18" text-anchor="middle" dominant-baseline="central" fill="${fill}">${t}</text>`;
  ROWS.forEach((r, j) => {
    const y = 8 + 50 * j;
    out.push(text(26, y + 23, r, 'var(--mute)'));
    LISTS[r].forEach((q, i) => {
      const x = 50 + 66 * i, on = s[r] === i, k = 10 * (j + 1) + i, box = `x="${x}" y="${y}" width="60" height="44" rx="6"`;
      const inside = `<rect ${box} fill="${on ? `var(--${hue[r]})` : 'var(--panel)'}" stroke="var(--${hue[r]})" stroke-width="2"/>${text(x + 30, y + 23, plain(q), on ? 'var(--on-accent)' : 'var(--ink)')}`;
      out.push(focus === null ? inside : `<g role="button" class="mv-cell" data-cell="${k}" tabindex="${k === focus ? 0 : -1}" aria-label="${r} = ${plain(q)}" aria-pressed="${on}">${inside}<rect ${box} class="mv-cell-pad"/></g>`);
    });
  });
  coefficients(s).forEach((q, k) => {
    const x = 14 + 125 * (k % 3), y = 190 + 74 * Math.floor(k / 3);
    out.push(text(x + 61, y - 13, k ? `x${k > 1 ? '⁰¹²³⁴⁵'[k] : ''}` : '1', 'var(--mute)'));
    out.push(`<rect x="${x + 2}" y="${y}" width="118" height="44" rx="6" fill="${q[0] ? 'color-mix(in srgb, var(--blue) 24%, var(--panel))' : 'var(--panel)'}" stroke="var(--line)" stroke-width="1.5"/>${text(x + 61, y + 23, plain(q))}`);
  });
  return out.join('');
}
