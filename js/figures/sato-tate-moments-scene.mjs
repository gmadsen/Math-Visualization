// ABOUTME: The mathematics of the sato-tate-moments figure (sato-tate w-moments): Frobenius angles of three elliptic curves
// ABOUTME: from point counts, the averages of U_1…U_8 over the primes, and their limits. No DOM.
// @ts-check

/**
 * y² = x³ + ax + b. `cm` says whether the curve has complex multiplication.
 * x³ − x + 1 has none: its j-invariant −6912/23 is not an integer.
 * @type {Record<string, { tex: string, a: number, b: number, cm: boolean }>}
 */
export const CURVES = {
  plain: { tex: 'y^2=x^3-x+1', a: -1, b: 1, cm: false },
  gauss: { tex: 'y^2=x^3-x', a: -1, b: 0, cm: true },
  cube: { tex: 'y^2=x^3+1', a: 0, b: 1, cm: true },
};
export const START = { key: 'plain', step: 0 };
/** The bounds X the slider steps through. */
export const BOUNDS = [100, 200, 500, 1000, 2000, 5000, 10000];
export const DEGREES = [1, 2, 3, 4, 5, 6, 7, 8];

/** @param {number} max */
export function primesTo(max) {
  const composite = new Uint8Array(max + 1), out = [];
  for (let p = 2; p <= max; p++) {
    if (composite[p]) continue;
    out.push(p);
    for (let q = p * p; q <= max; q += p) composite[q] = 1;
  }
  return out;
}

/** a_p = p + 1 − #E(F_p) for an odd prime p of good reduction, as −Σ over x of the Legendre symbol of f(x). @param {number} a @param {number} b @param {number} p */
export function trace(a, b, p) {
  const symbol = new Int8Array(p).fill(-1);
  for (let y = 1; 2 * y < p; y++) symbol[(y * y) % p] = 1;
  symbol[0] = 0;
  let sum = 0;
  for (let x = 0; x < p; x++) sum += symbol[((((x * x + a) % p) * x + b) % p + p) % p];
  return 0 - sum; // not −sum, which would make −0 of 0
}

/** @type {Record<string, { p: number, cos: number }[]>} */
const angles = {};
/** cos θ_p = a_p / 2√p at every good odd prime up to the largest bound, computed once a curve. @param {string} key */
export function frobenius(key) {
  if (!angles[key]) {
    const { a, b } = CURVES[key], disc = 4 * a ** 3 + 27 * b ** 2;
    angles[key] = primesTo(BOUNDS[BOUNDS.length - 1]).filter((p) => p > 2 && disc % p !== 0).map((p) => ({ p, cos: trace(a, b, p) / (2 * Math.sqrt(p)) }));
  }
  return angles[key];
}

/** The number N of good primes up to X and the average of each U_n(cos θ_p) over them. @param {string} key @param {number} X */
export function averages(key, X) {
  const sums = DEGREES.map(() => 0);
  let count = 0;
  for (const { p, cos } of frobenius(key)) {
    if (p > X) break;
    count++;
    let last = 1, u = 2 * cos;
    for (let k = 0; k < sums.length; k++) { sums[k] += u; [last, u] = [u, 2 * cos * u - last]; }
  }
  return { count, means: sums.map((s) => s / count) };
}

/**
 * The limit of the average of U_n. Without complex multiplication it is 0
 * (Sato–Tate). With it, a_p = 0 at half the primes, where U_n(0) is 0 for odd
 * n and (−1)^(n/2) for even n, and at the other half θ_p is uniform on [0, π],
 * where U_n has mean 0 for odd n and 1 for even n.
 * @param {string} key @param {number} n
 */
export const limit = (key, n) => (CURVES[key].cm && n % 2 === 0 ? (1 + (-1) ** (n / 2)) / 2 : 0);
/** Which averages stay away from 0, as the prediction's options name them. @param {string} key */
export const staysAway = (key) => DEGREES.filter((n) => limit(key, n) !== 0).join(',');

/** Twice the standard error of an average over `count` independent Sato–Tate angles: U_n has mean 0 and variance 1. @param {number} count */
export const band = (count) => 2 / Math.sqrt(count);

/** @param {number} v */
const fixed = (v) => (v < 0 ? '-' : '') + Math.abs(v).toFixed(2);
/** @param {string} key @param {number} X */
export function readoutTeX(key, X) {
  const { count, means } = averages(key, X), b = band(count);
  const out = DEGREES.filter((n) => Math.abs(means[n - 1]) > b);
  const which = out.length ? `Outside the band: ${out.map((n) => `$n=${n}$ (average $${fixed(means[n - 1])}$)`).join(', ')}.` : 'Every average is inside the band.';
  return `$${CURVES[key].tex}$: ${count} primes up to ${X.toLocaleString('en-US').replace(',', '{,}').replace(/^(.*)$/, '$$$1$$')}. The band is $\\pm2/\\sqrt{${count}}=\\pm${b.toFixed(2)}$. ${which}`;
}

const W = 640, H = 270, LEFT = 46, RIGHT = 14, TOP = 14, BOTTOM = 42;
export const BAND_FILL = 'color-mix(in srgb, var(--mute) 26%, transparent)';
export const Y_DOMAIN = [-0.6, 1.2];
/** The opening state as a still picture: the bars, the band and the axis. @param {string} key @param {number} X */
export function barsSvg(key, X) {
  const { count, means } = averages(key, X), b = band(count);
  const y = (/** @type {number} */ v) => TOP + ((Y_DOMAIN[1] - v) / (Y_DOMAIN[1] - Y_DOMAIN[0])) * (H - TOP - BOTTOM), slot = (W - LEFT - RIGHT) / 8;
  const r = (/** @type {number} */ v) => Math.round(v * 10) / 10;
  return `<svg class="mv-static-only" viewBox="0 0 ${W} ${H}" role="img"><title>Averages of U_1 to U_8 over the ${count} good primes up to ${X}, with the band of width 2 over root ${count}</title>`
    + `<rect x="${LEFT}" y="${r(y(b))}" width="${W - LEFT - RIGHT}" height="${r(y(-b) - y(b))}" fill="${BAND_FILL}"/>`
    + [-0.5, 0, 0.5, 1].map((v) => `<path d="M${LEFT} ${r(y(v))}H${W - RIGHT}" stroke="var(--${v ? 'line' : 'mute'})"/><text x="${LEFT - 8}" y="${r(y(v) + 4)}" text-anchor="end" font-size="13" fill="var(--mute)">${String(v).replace('-', '−')}</text>`).join('')
    + means.map((m, k) => `<rect x="${r(LEFT + slot * (k + 0.2))}" y="${r(y(Math.max(m, 0)))}" width="${r(slot * 0.6)}" height="${r(Math.abs(y(m) - y(0)))}" fill="var(--${Math.abs(m) > b ? 'yellow' : 'cyan'})"/><text x="${r(LEFT + slot * (k + 0.5))}" y="${H - BOTTOM + 18}" text-anchor="middle" font-size="13" fill="var(--mute)">${k + 1}</text>`).join('')
    + `<text x="${(LEFT + W - RIGHT) / 2}" y="${H - 5}" text-anchor="middle" font-size="13" fill="var(--mute)">n</text></svg>`;
}
