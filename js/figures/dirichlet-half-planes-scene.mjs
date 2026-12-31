// ABOUTME: The mathematics and the s-plane picture of the dirichlet-half-planes figure (dirichlet-series-euler-products
// ABOUTME: w-halfplane): three series with their abscissas, and their partial sums up to 100000 terms. No DOM.
// @ts-check

/**
 * Three Dirichlet series Σ aₙ n^(−s). `c` and `abs` are the abscissas of
 * convergence and of absolute convergence. On the line Re s = c each of the
 * three diverges, and on Re s = abs none converges absolutely, so both
 * comparisons in verdict() are strict.
 * @type {Record<string, { tex: string, a: (n: number) => number, c: number, abs: number }>}
 */
export const SERIES = {
  eta: { tex: 'a_n=(-1)^{n+1}', a: (n) => (n % 2 ? 1 : -1), c: 0, abs: 1 },
  zeta: { tex: 'a_n=1', a: () => 1, c: 1, abs: 1 },
  root: { tex: 'a_n=(-1)^{n+1}\\sqrt n', a: (n) => (n % 2 ? 1 : -1) * Math.sqrt(n), c: 0.5, abs: 1.5 },
};
export const START = { key: 'eta', sigma: 1.5, t: 2 };
export const TERMS = 100000;
export const RANGE = { sigma: [-0.5, 2.5], t: [-10, 10], stepSigma: 0.05, stepT: 0.5 };

/** @typedef {'absolute' | 'conditional' | 'diverges'} Verdict */
/** @param {string} key @param {number} sigma @returns {Verdict} */
export function verdict(key, sigma) {
  const { c, abs } = SERIES[key], s = Math.round(sigma * 100) / 100; // the reader's s is on a 0.05 grid
  return s > abs ? 'absolute' : s > c ? 'conditional' : 'diverges';
}

/** The point of the grid nearest to s = sigma + it, inside the plane drawn. @param {number} sigma @param {number} t */
export function snap(sigma, t) {
  const at = (/** @type {number} */ v, /** @type {number[]} */ [lo, hi], /** @type {number} */ step) => Math.round(Math.min(hi, Math.max(lo, Math.round(v / step) * step)) * 100) / 100;
  return { sigma: at(sigma, RANGE.sigma, RANGE.stepSigma), t: at(t, RANGE.t, RANGE.stepT) };
}

const BINS = 240;
/**
 * Re Σ_{n≤N} aₙ n^(−s) and Σ_{n≤N} |aₙ| n^(−σ) for N up to TERMS, one row for
 * each step of log N: the least and greatest value the first sum takes there
 * (with the value it enters with, so consecutive rows join), and the last of the second.
 * @param {string} key @param {number} sigma @param {number} t
 */
export function partialSums(key, sigma, t) {
  const { a } = SERIES[key];
  /** @type {{ n: number, lo: number, hi: number, size: number }[]} */ const rows = [];
  let re = 0, size = 0, bin = -1;
  for (let n = 1; n <= TERMS; n++) {
    const log = Math.log(n), term = a(n) * Math.exp(-sigma * log), before = re;
    re += t ? term * Math.cos(t * log) : term;
    size += Math.abs(term);
    const k = Math.floor((BINS * log) / Math.log(TERMS));
    if (k !== bin) { bin = k; rows.push({ n, lo: n > 1 ? Math.min(before, re) : re, hi: n > 1 ? Math.max(before, re) : re, size }); }
    const row = rows[rows.length - 1];
    row.lo = Math.min(row.lo, re); row.hi = Math.max(row.hi, re); row.size = size;
  }
  return rows;
}

// The s-plane, in the units of its viewBox.
export const PLANE = { w: 360, h: 300, x0: 34, x1: 346, y0: 30, y1: 238 };
/** @param {number} sigma */
export const planeX = (sigma) => PLANE.x0 + ((sigma - RANGE.sigma[0]) / (RANGE.sigma[1] - RANGE.sigma[0])) * (PLANE.x1 - PLANE.x0);
/** @param {number} t */
export const planeY = (t) => PLANE.y1 - ((t - RANGE.t[0]) / (RANGE.t[1] - RANGE.t[0])) * (PLANE.y1 - PLANE.y0);
/** The s under a point of the viewBox. @param {number} x @param {number} y */
export const planeAt = (x, y) => snap(
  RANGE.sigma[0] + ((x - PLANE.x0) / (PLANE.x1 - PLANE.x0)) * (RANGE.sigma[1] - RANGE.sigma[0]),
  RANGE.t[0] + ((PLANE.y1 - y) / (PLANE.y1 - PLANE.y0)) * (RANGE.t[1] - RANGE.t[0]),
);

/** The mark a tried point leaves: its shape as well as its colour says the verdict. @param {Verdict} v @param {number} x @param {number} y */
function mark(v, x, y) {
  if (v === 'absolute') return `<circle cx="${x}" cy="${y}" r="4" fill="var(--green)"/>`;
  if (v === 'conditional') return `<circle cx="${x}" cy="${y}" r="3.6" fill="none" stroke="var(--yellow)" stroke-width="2"/>`;
  return `<path d="M${x - 3.5} ${y - 3.5}l7 7m0 -7l-7 7" stroke="var(--pink)" stroke-width="2" fill="none"/>`;
}
const sub = (/** @type {string} */ i) => `<tspan font-style="italic">σ</tspan><tspan font-size="10" dy="3">${i}</tspan><tspan dy="-3"> </tspan>`;

/**
 * Everything in the plane but the handle: axes, the points tried so far, and,
 * if asked for, the half-planes.
 * @param {string} key @param {{ sigma: number, t: number }[]} tried @param {boolean} regions
 */
export function planeMarkup(key, tried, regions) {
  const { x0, x1, y0, y1 } = PLANE, { c, abs } = SERIES[key], out = [];
  if (regions) {
    const wash = (/** @type {number} */ a, /** @type {number} */ b, /** @type {string} */ hue) => { if (b > a) out.push(`<rect x="${planeX(a)}" y="${y0}" width="${planeX(b) - planeX(a)}" height="${y1 - y0}" fill="color-mix(in srgb, var(--${hue}) 16%, transparent)"/>`); };
    wash(RANGE.sigma[0], c, 'pink'); wash(c, abs, 'yellow'); wash(abs, RANGE.sigma[1], 'green');
    for (const v of new Set([c, abs])) {
      const name = c === abs ? `${sub('c')}= ${sub('a')}` : sub(v === c ? 'c' : 'a');
      out.push(`<line x1="${planeX(v)}" x2="${planeX(v)}" y1="${y0}" y2="${y1}" stroke="var(--ink)" stroke-dasharray="5 4"/><text x="${planeX(v)}" y="${y0 - 9}" text-anchor="middle" font-size="13">${name}</text>`);
    }
  }
  out.push(`<path d="M${x0} ${planeY(0)}H${x1}M${planeX(0)} ${y0}V${y1}" stroke="var(--line)" fill="none"/><path d="M${x0} ${y0}V${y1}H${x1}" stroke="var(--mute)" fill="none"/>`);
  for (const v of [0, 1, 2]) out.push(`<path d="M${planeX(v)} ${y1}v5" stroke="var(--mute)"/><text x="${planeX(v)}" y="${y1 + 18}" text-anchor="middle" font-size="12" fill="var(--mute)">${v}</text>`);
  for (const v of [-10, 0, 10]) out.push(`<path d="M${x0} ${planeY(v)}h-5" stroke="var(--mute)"/><text x="${x0 - 8}" y="${planeY(v) + 4}" text-anchor="end" font-size="12" fill="var(--mute)">${v < 0 ? `−${-v}` : v}</text>`);
  out.push(`<text x="${x1}" y="${y1 + 18}" text-anchor="end" font-size="12" fill="var(--mute)">Re <tspan font-style="italic">s</tspan></text><text x="${x0 - 26}" y="${y0 - 10}" font-size="12" fill="var(--mute)">Im <tspan font-style="italic">s</tspan></text>`);
  for (const p of tried) out.push(mark(verdict(key, p.sigma), planeX(p.sigma), planeY(p.t)));
  const legend = y1 + 42;
  out.push(mark('absolute', 12, legend), `<text x="21" y="${legend + 4}" font-size="12">absolutely</text>`,
    mark('conditional', 98, legend), `<text x="107" y="${legend + 4}" font-size="12">converges, not absolutely</text>`,
    mark('diverges', 268, legend), `<text x="277" y="${legend + 4}" font-size="12">diverges</text>`);
  return out.join('');
}

/** @param {number} v */
const num = (v) => String(v);
/** s as the reader writes it, in TeX. @param {{ sigma: number, t: number }} s */
export const sTeX = ({ sigma, t }) => (t === 0 ? num(sigma) : `${sigma === 0 ? '' : num(sigma)}${t < 0 ? '-' : sigma === 0 ? '' : '+'}${Math.abs(t) === 1 ? '' : num(Math.abs(t))}i`);

/** @param {string} key @param {{ sigma: number, t: number }} s */
export function readoutTeX(key, s) {
  const says = {
    absolute: 'converges absolutely: both curves level off',
    conditional: 'converges, but not absolutely: the partial sums settle, while the sum of the sizes $|a_n|n^{-\\sigma}$ grows without bound',
    diverges: 'diverges: the partial sums never settle',
  }[verdict(key, s.sigma)];
  const { c, abs } = SERIES[key];
  const near = Math.abs(s.sigma - c) < 0.21 || Math.abs(s.sigma - abs) < 0.21 ? ' This close to an edge it happens slowly, and $10^5$ terms may not show it.' : '';
  return `With $${SERIES[key].tex}$, the series at $s=${sTeX(s)}$ ${says}.${near}`;
}
