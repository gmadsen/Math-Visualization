// ABOUTME: The mathematics of the bell-samples figure (quantum-information w-bell-samples): repeated finite CHSH
// ABOUTME: experiments on three sources, drawn from a seed, with their exact values of S. No DOM.
// @ts-check

/** How each of the averages (a₀,b₀), (a₀,b₁), (a₁,b₀), (a₁,b₁) enters S. */
export const SIGNS = [1, 1, 1, -1];
/** Pairs in each of the four groups, by slider step. */
export const PAIRS = [25, 100, 400, 1600];
export const RUNS = 40;
export const START = { step: 0, seed: 7 };

/** The tables [A₀, A₁, B₀, B₁] of results ±1 with S = 2. */
export const TABLES = Array.from({ length: 16 }, (_, m) => [0, 1, 2, 3].map((k) => ((m >> k) & 1 ? -1 : 1))).filter((t) => products(t).reduce((s, v, k) => s + SIGNS[k] * v, 0) === 2);

/** The four products of a table's results. @param {number[]} t */
function products([a0, a1, b0, b1]) {
  return [a0 * b0, a0 * b1, a1 * b0, a1 * b1];
}

/** E(a, b) = −a·b for the singlet, at directions a₀, a₁, b₀, b₁ given in degrees in one plane. @param {number[]} d */
export function singlet([a0, a1, b0, b1]) {
  return [[a0, b0], [a0, b1], [a1, b0], [a1, b1]].map(([a, b]) => -Math.cos(((a - b) * Math.PI) / 180));
}

/** @typedef {{ key: string, name: string, means: number[] }} Source */
/** The three sources, with their four exact averages. @type {Source[]} */
export const SOURCES = [
  { key: 'tables', name: 'tables dealt in advance', means: [0, 1, 2, 3].map((k) => TABLES.reduce((s, t) => s + products(t)[k], 0) / TABLES.length) },
  { key: 'within', name: 'singlet, within the bound', means: singlet([0, 90, 225, 210]) },
  { key: 'best', name: 'singlet, best directions', means: singlet([0, 90, 225, 135]) },
];

/** S from four averages. @param {number[]} means */
export const combine = (means) => means.reduce((s, e, k) => s + SIGNS[k] * e, 0);
/** The standard deviation of the estimate of S from n pairs in each group. @param {Source} source @param {number} n */
export const spread = (source, n) => Math.sqrt(source.means.reduce((s, e) => s + 1 - e * e, 0) / n);

/** Numbers in [0, 1) from a seed (mulberry32). @param {number} seed */
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The estimate of S from one experiment: n pairs measured in each of the four
 * groups. A dealt pair draws its whole table and shows one product; a singlet
 * pair shows equal results with probability (1 + E)/2.
 * @param {Source} source @param {number} n @param {() => number} rand
 */
export function experiment(source, n, rand) {
  const estimates = SIGNS.map((_, k) => {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += source.key === 'tables' ? products(TABLES[Math.floor(rand() * TABLES.length)])[k] : rand() < (1 + source.means[k]) / 2 ? 1 : -1;
    return sum / n;
  });
  return combine(estimates);
}

/** The estimates of RUNS experiments on each source. @param {number} n @param {number} seed @returns {number[][]} */
export function estimates(n, seed) {
  return SOURCES.map((source, k) => {
    const rand = random(seed * 1000 + 10 * k + n);
    return Array.from({ length: RUNS }, () => experiment(source, n, rand));
  });
}

/** An estimate counts as above the bound only past rounding: an estimate of exactly 2 is not. @param {number} s */
export const beyond = (s) => s > 2 + 1e-9;
/** The sources with some estimate above 2, as the prediction's options name them. @param {number[][]} runs */
export const crossing = (runs) => SOURCES.filter((_, k) => runs[k].some(beyond)).map((s) => s.key).join(',');

/** @param {number[][]} runs @param {number} n */
export function readoutTeX(runs, n) {
  const of = (/** @type {number} */ k) => `${runs[k].filter(beyond).length}`;
  return `Estimates above $2$, out of ${RUNS}: ${of(0)} from tables, ${of(1)} from the singlet within the bound, ${of(2)} at its best directions. The spread for tables is $\\pm${spread(SOURCES[0], n).toFixed(2)}$.`;
}

export const H = 300, TOP = 34, BOTTOM = 44, SIDE = 16, DOMAIN = [0, 4], ROW = (H - TOP - BOTTOM) / 3;
export const BAND_FILL = 'color-mix(in srgb, var(--mute) 26%, transparent)';
/** The caption of a source's row. @param {Source} s */
export const caption = (s) => `${s.name}: exact S = ${combine(s.means).toFixed(2)}`;

/** The opening state as a still picture: the bound and each source's exact value, no sample. */
export function exactSvg() {
  const W = 640, x = (/** @type {number} */ v) => Math.round((SIDE + (v / DOMAIN[1]) * (W - 2 * SIDE)) * 10) / 10;
  return `<svg class="mv-static-only" viewBox="0 0 ${W} ${H}" role="img"><title>${SOURCES.map(caption).join('; ')}</title>`
    + `<rect x="${x(0)}" y="${TOP}" width="${x(2) - x(0)}" height="${H - TOP - BOTTOM}" fill="${BAND_FILL}"/><path d="M${x(2)} ${TOP}V${H - BOTTOM}" stroke="var(--mute)" stroke-width="2"/>`
    + `<text x="${x(2)}" y="${TOP - 12}" text-anchor="middle" font-size="13">the bound, 2</text>`
    + [0, 1, 2, 3, 4].map((v) => `<text x="${x(v)}" y="${H - BOTTOM + 18}" text-anchor="middle" font-size="13" fill="var(--mute)">${v}</text>`).join('')
    + SOURCES.map((s, k) => { const y = Math.round(TOP + k * ROW); return `<path d="M${x(combine(s.means))} ${y + 28}V${Math.round(y + ROW - 4)}" stroke="var(--pink)" stroke-width="3"/><text x="${SIDE + 6}" y="${y + 18}" font-size="13">${caption(s)}</text>`; }).join('')
    + `<text x="${W / 2}" y="${H - 6}" text-anchor="middle" font-size="13" fill="var(--mute)">estimate of S</text></svg>`;
}
