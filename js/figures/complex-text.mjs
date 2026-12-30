// ABOUTME: Complex numbers as the Möbius figures write and read them: TeX for readouts, plain text for screen readers,
// ABOUTME: and what a reader types into a coefficient field.
// @ts-check
//
// No DOM and no library. Unit tests: scripts/test-mobius-coordinates.mjs.

/** @typedef {import('./projective-line.mjs').Cx} Cx */
/** @typedef {Cx | null} Val  a value in the chart, or null for infinity */

/** @param {number} v @param {number} digits */
export const num = (v, digits) => {
  const r = Math.abs(v) >= 1000 ? +v.toPrecision(4) : +v.toFixed(digits);
  return Math.abs(r) >= 1e5 ? r.toExponential(1).replace(/\.0?e\+?(-?)(\d+)/, ' \\cdot 10^{$1$2}').replace(/e\+?(-?)(\d+)/, ' \\cdot 10^{$1$2}') : String(r === 0 ? 0 : r);
};
/** A complex number the way a person writes it, in TeX. @param {Val} z @param {number} [digits] */
export function tex(z, digits = 2) {
  if (!z) return '\\infty';
  const re = num(z[0], digits), im = num(Math.abs(z[1]), digits);
  if (im === '0') return re;
  const i = im === '1' ? 'i' : `${im}i`;
  return re === '0' ? `${z[1] < 0 ? '-' : ''}${i}` : `${re} ${z[1] < 0 ? '-' : '+'} ${i}`;
}
/** The same for a screen reader and the figure's own text. @param {Val} z */
export const plain = (z) => tex(z).replace('\\infty', '∞').replaceAll('-', '−').replace(/ \\cdot 10\^\{(−?\d+)\}/g, ' × 10^$1');

/** Every digit of a number of 0 or more, without an exponent, which parse() does not read. @param {number} v */
function digits(v) {
  const [m, e] = String(v).split('e');
  return e ? `0.${'0'.repeat(-e - 1)}${m.replace('.', '')}` : m;
}
/** A complex number for a field the reader can edit: nothing rounded, so parse() gives back z (below 10^21). @param {Cx} z */
export function field([re, im]) {
  const sign = (/** @type {number} */ v) => (v < 0 ? '−' : ''), a = Math.abs(re), b = Math.abs(im);
  if (b === 0) return sign(re) + digits(a);
  const i = `${b === 1 ? '' : digits(b)}i`;
  return a === 0 ? sign(im) + i : `${sign(re)}${digits(a)}${im < 0 ? '−' : '+'}${i}`;
}

/**
 * What a reader typed: 2, -1.5, i, -3i, 1+2i, 1/2; null if it is not a number.
 * @param {string} text @returns {Cx | null}
 */
export function parse(text) {
  const t = text.replace(/\s+/g, '').replaceAll('−', '-');
  const N = '(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:/\\d+)?';
  // A real part alone, an imaginary part alone, or both with a sign between.
  const m = new RegExp(`^(?:([+-]?${N})|([+-]?)(${N})?i|([+-]?${N})([+-])(${N})?i)$`).exec(t);
  if (!m) return null;
  const read = (/** @type {string | undefined} */ s) => { const [a, b = '1'] = (s ?? '1').split('/'); return +a / +b; };
  const re = m[1] ? read(m[1]) : m[4] ? read(m[4]) : 0;
  const im = m[1] ? 0 : m[4] ? (m[5] === '-' ? -1 : 1) * read(m[6]) : (m[2] === '-' ? -1 : 1) * read(m[3]);
  return Number.isFinite(re) && Number.isFinite(im) ? [re + 0, im + 0] : null;
}
