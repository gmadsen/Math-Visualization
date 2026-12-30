// ABOUTME: The board of the page on ordinary differential equations as data: the coefficients of a series that solves Hermite's
// ABOUTME: equation, with what each press does, the goals, the readout and the SVG picture.
// @ts-check
//
// No DOM and no library: the build draws the static form with draw() and the
// live figure (series-cells.mjs) uses the same call. Unit tests:
// scripts/test-series-cells.mjs.

/** @typedef {'hermite'} Mode */
/** The equation is u″ − 2tu′ + 2λu = 0; the first two coefficients are 0 or 1. @typedef {{ l: number, a: number, b: number }} State */
/** @typedef {[number, number]} Q  a fraction in lowest terms, the second number positive */

export const TERMS = 8, TOP = 6;

// ---------------------------------------------------------------------------
// The mathematics.
// ---------------------------------------------------------------------------

const gcd = (/** @type {number} */ a, /** @type {number} */ b) => { while (b) [a, b] = [b, a % b]; return Math.abs(a); };
/** @param {number} p @param {number} q @returns {Q} */
const frac = (p, q) => { const g = gcd(p, q) || 1; return [p / g + 0, q / g]; };
/** The first coefficients of the solution: a₍ₖ₊₂₎ = 2(k − λ)/((k+1)(k+2)) · aₖ. @param {State} s @returns {Q[]} */
export function coefficients({ l, a, b }) {
  const out = /** @type {Q[]} */ ([[a, 1], [b, 1]]);
  for (let k = 0; k + 2 < TERMS; k++) out.push(frac(2 * (k - l) * out[k][0], (k + 1) * (k + 2) * out[k][1]));
  return out;
}
/** The degree if the series stops, −1 for the solution 0, and Infinity if it never stops. @param {State} s */
export function degree({ l, a, b }) {
  if (!a && !b) return -1;
  return (l % 2 ? a : b) ? Infinity : l;
}

// ---------------------------------------------------------------------------
// What a press does.
// ---------------------------------------------------------------------------

/** Buttons: 1l for the numbers λ, 20 and 21 for the first two coefficients. @param {Mode} _mode */
export const buttons = (_mode) => [...Array.from({ length: TOP + 1 }, (_, l) => 10 + l), 20, 21];
/** @param {Mode} _mode @returns {State} */
export const opening = (_mode) => ({ l: 1, a: 1, b: 0 });
/** @param {Mode} mode @param {State} s @param {number} k @returns {State} */
export function pressed(mode, s, k) {
  if (!buttons(mode).includes(k)) return s;
  return k < 20 ? { ...s, l: k - 10 } : k === 20 ? { ...s, a: 1 - s.a } : { ...s, b: 1 - s.b };
}
/** @param {Mode} _mode @param {number} k @param {number} dx @param {number} dy */
export function neighbour(_mode, k, dx, dy) {
  const r = Math.min(2, Math.max(1, Math.floor(k / 10) + dy));
  return 10 * r + Math.min(r === 1 ? TOP : 1, Math.max(0, (k % 10) + dx));
}
/** @param {Mode} _mode @param {State} s @param {number} k */
export const settle = (_mode, s, k) => (k < 10 ? 10 + s.l : k);
/** @param {Mode} _mode @returns {[number, number]} */
export const sizeOf = (_mode) => [400, 236];

const tex = (/** @type {Q} */ [p, q]) => (q === 1 ? `${p}` : `${p < 0 ? '-' : ''}\\tfrac{${Math.abs(p)}}{${q}}`);
const power = (/** @type {number} */ k) => (k === 0 ? '' : k === 1 ? 't' : `t^{${k}}`);
/** @param {State} s */
function series(s) {
  const c = coefficients(s).map((q, k) => ({ q, k })).filter(({ q }) => q[0]);
  if (!c.length) return '0';
  const shown = degree(s) === Infinity ? c.slice(0, 4) : c;
  return shown.map(({ q, k }, i) => { const one = k > 0 && q[1] === 1 && Math.abs(q[0]) === 1, sign = q[0] < 0 ? '-' : i ? '+' : ''; return `${sign}${one ? '' : tex([Math.abs(q[0]), q[1]])}${power(k)}`; }).join('') + (degree(s) === Infinity ? '+\\cdots' : '');
}
/** @param {Mode} _mode @param {State} s */
export function readoutTeX(_mode, s) {
  const d = degree(s);
  return `$\\lambda=${s.l}$: $u=${series(s)}$. ${d === Infinity ? 'The series never stops.' : d < 0 ? 'This is the solution $0$.' : `The series stops: $u$ is a polynomial of degree $${d}$.`}`;
}

/** @typedef {{ goal: string, check: (s: State) => true | string, why: string, impossible?: boolean, hint?: string }} Goal */
/** @type {Record<Mode, Goal[]>} */
export const GOALS = {
  hermite: [
    {
      goal: 'Find a solution that is a polynomial of degree $4$.',
      check: (s) => { const d = degree(s); return d === 4 || (d === Infinity ? 'this series never stops.' : d < 0 ? 'this is the solution $0$.' : `this one has the degree $${d}$.`); },
      why: 'For $\\lambda=4$ the factor $k-\\lambda$ is $0$ at $k=4$. So $a_6=0$, and all later even coefficients are $0$ too. We also need $a_1=0$.',
      hint: 'At which $k$ does the factor $k-\\lambda$ become $0$?',
    },
    {
      goal: 'Take $\\lambda=3$ and find a series that never stops.',
      check: (s) => (s.l !== 3 ? 'this is not $\\lambda=3$.' : degree(s) === Infinity || 'this one stops.'),
      why: 'The even coefficients pass $k=0,2,4,\\dots$ and never meet $k=3$. For large $t$ this solution grows about as fast as $e^{t^2}$.',
      hint: 'The even and the odd coefficients do not know of each other.',
    },
    {
      goal: 'Find a $\\lambda$ for which the series stops although $a_0=a_1=1$.',
      impossible: true,
      check: (s) => (!s.a || !s.b ? 'one of the first two coefficients is $0$.' : `the ${s.l % 2 ? 'even' : 'odd'} coefficients never stop.`),
      why: 'A whole number $\\lambda$ is even or odd. It stops only the coefficients of its own kind.',
    },
  ],
};

// ---------------------------------------------------------------------------
// The picture.
// ---------------------------------------------------------------------------

/** The shapes of the picture; with `focus` null (the static form) no part is a button. @param {Mode} mode @param {State} s @param {number | null} [focus] */
export function draw(mode, s, focus = null) {
  const W = 88, H = 44, left = 24, out = /** @type {string[]} */ ([]);
  const text = (/** @type {number} */ x, /** @type {number} */ y, /** @type {string} */ t, fill = 'var(--ink)', anchor = 'middle') => `<text x="${x}" y="${y}" font-size="18" text-anchor="${anchor}" dominant-baseline="central" fill="${fill}">${t}</text>`;
  const button = (/** @type {number} */ k, /** @type {string} */ label, /** @type {boolean} */ on, /** @type {string} */ inside, /** @type {string} */ box) => (focus === null ? inside : `<g role="button" class="mv-cell" data-cell="${k}" tabindex="${k === focus ? 0 : -1}" aria-label="${label}" aria-pressed="${on}">${inside}<rect ${box} class="mv-cell-pad"/></g>`);
  out.push(text(left, 32, 'λ', 'var(--mute)'));
  for (let l = 0; l <= TOP; l++) {
    const x = 44 + 48 * l, on = l === s.l, box = `x="${x}" y="10" width="43" height="${H}" rx="6"`;
    out.push(button(10 + l, `lambda = ${l}`, on, `<rect ${box} fill="${on ? 'var(--yellow)' : 'var(--panel)'}" stroke="var(--yellow)" stroke-width="2"/>${text(x + 21.5, 33, `${l}`, on ? 'var(--on-accent)' : 'var(--ink)')}`, box));
  }
  coefficients(s).forEach(([p, q], k) => {
    const c = k % 4, r = Math.floor(k / 4), x = left + W * c, y = 98 + 84 * r, free = k < 2, box = `x="${x + 2}" y="${y}" width="${W - 4}" height="${H}" rx="6"`, says = `${p < 0 ? '−' : ''}${Math.abs(p)}${q === 1 ? '' : `/${q}`}`;
    const shape = `<rect ${box} fill="${p ? `color-mix(in srgb, var(--${k % 2 ? 'violet' : 'blue'}) 24%, var(--panel))` : 'var(--panel)'}" stroke="var(--${free ? 'yellow' : 'line'})" stroke-width="${free ? 2 : 1.5}"/>${text(x + W / 2, y + H / 2 + 1, says)}`;
    out.push(text(x + W / 2, y - 14, `a${'₀₁₂₃₄₅₆₇'[k]}`, 'var(--mute)'));
    out.push(free ? button(20 + k, `coefficient a${k} = ${p}`, !!p, shape, box) : shape);
  });
  return out.join('');
}
