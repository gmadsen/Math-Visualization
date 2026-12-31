// ABOUTME: Pure math and SVG scene builder for probability-theory w-dml (#848):
// ABOUTME: exact standardized Binomial(n, 1/2) PMF bars, pinned reference step profile, and fixed standard normal curve.
// @ts-check

/** @typedef {{ n: number, refN: number | null }} State */
/** @typedef {{ k: number, z: number, prob: number, height: number, width: number }} Bar */

export const N_MIN = 2;
export const N_MAX = 40;
export const Z_MIN = -4;
export const Z_MAX = 4;
export const D_MAX = 0.46;
export const VIEW_W = 640;
export const VIEW_H = 360;

/** Live opening state: paused at n = 4 so gaps and discreteness are unmistakable. @type {State} */
export const START = { n: 4, refN: null };

/** Static / no-JS / reduced-motion comparison state: n = 40 bars over pinned n = 4 outline. @type {State} */
export const STATIC_STATE = { n: 40, refN: 4 };

export const PREDICTIONS = [
  {
    value: 'gaps',
    label: 'The bars get narrower and fill in the gaps and tails while each bar keeps area $P(S_n=k)$',
  },
  {
    value: 'wider',
    label: 'The bars get wider and taller so they cover more of the horizontal axis',
  },
  {
    value: 'shift',
    label: 'The center of the bars drifts steadily to the right as $n$ increases',
  },
];

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

/** @param {number} n */
export function clampN(n) {
  return Math.max(N_MIN, Math.min(N_MAX, Math.round(n)));
}

/** Standard normal density φ(z). @param {number} z */
export function normalPdf(z) {
  return Math.exp(-0.5 * z * z) * INV_SQRT_2PI;
}

/**
 * Exact Binomial(n, 1/2) PMF array P[0..n] via stable integer-ratio recurrence.
 * Exact to machine precision for all n in [N_MIN, N_MAX].
 * @param {number} n
 * @returns {number[]}
 */
export function binomPMF(n) {
  const m = clampN(n);
  const probs = new Array(m + 1);
  probs[0] = Math.pow(0.5, m);
  for (let k = 1; k <= m; k++) {
    probs[k] = (probs[k - 1] * (m - k + 1)) / k;
  }
  return probs;
}

/**
 * Standardized bars for Z_n = (S_n - n/2) / (0.5 * sqrt(n)).
 * Each bar has width 1/sigma and height P(S_n = k) * sigma, so bar area = P(S_n = k)
 * and total bar area = 1, directly comparable to the density φ(z).
 * @param {number} n
 * @returns {{ n: number, mu: number, sigma: number, stepZ: number, bars: Bar[] }}
 */
export function standardizedBars(n) {
  const m = clampN(n);
  const mu = m / 2;
  const sigma = Math.sqrt(m) / 2;
  const stepZ = 1 / sigma;
  const probs = binomPMF(m);
  /** @type {Bar[]} */
  const bars = [];
  for (let k = 0; k <= m; k++) {
    const z = (k - mu) / sigma;
    const prob = probs[k];
    bars.push({ k, z, prob, height: prob * sigma, width: stepZ });
  }
  return { n: m, mu, sigma, stepZ, bars };
}

/**
 * Maximum pointwise density gap max_k |P(S_n = k) * sigma - φ(z_k)| across all k = 0..n.
 * @param {number} n
 */
export function maxDensityGap(n) {
  const { bars } = standardizedBars(n);
  let best = 0;
  for (const b of bars) {
    const gap = Math.abs(b.height - normalPdf(b.z));
    if (gap > best) best = gap;
  }
  return best;
}

/** @returns {string} */
export function predictionAnswer() {
  return 'gaps';
}

/** @param {State} state */
export function predictionWhy(state) {
  const ref = state.refN ?? START.n;
  const cur = clampN(state.n);
  const stepRef = (2 / Math.sqrt(ref)).toFixed(2);
  const stepCur = (2 / Math.sqrt(cur)).toFixed(2);
  return `Standardizing keeps the center at $z=0$ and total area $1$: raising $n$ from $${ref}$ to $${cur}$ shrinks the bar width $\\Delta z = 2/\\sqrt{n}$ from $${stepRef}$ to $${stepCur}$ and fills in both tails against the fixed $\\varphi(z)$ curve.`;
}

/**
 * Short readout (under 40 words) naming the current count, vertical density scale,
 * bar width, max density gap, and any pinned reference count.
 * @param {State} state
 */
export function readoutTeX(state) {
  const n = clampN(state.n);
  const sigma = Math.sqrt(n) / 2;
  const stepZ = 1 / sigma;
  const gap = maxDensityGap(n);
  if (state.refN !== null) {
    const r = clampN(state.refN);
    const rStep = 2 / Math.sqrt(r);
    const rGap = maxDensityGap(r);
    return `$n = ${n}$ ($\\Delta z = ${stepZ.toFixed(2)}$, max $|h_k-\\varphi| = ${gap.toFixed(3)}$) vs. pinned $n_0 = ${r}$ ($\\Delta z = ${rStep.toFixed(2)}$, max gap $${rGap.toFixed(3)}$). Height $h_k = P(S_n=k)\\sigma$.`;
  }
  return `$n = ${n}$ flips ($\\sigma = ${sigma.toFixed(2)}$, bar width $\\Delta z = ${stepZ.toFixed(2)}$): height $h_k = P(S_n=k)\\sigma$ so area $= P(S_n=k)$; max $|h_k - \\varphi(z_k)| = ${gap.toFixed(3)}$.`;
}

/** @param {number} v */
const f1 = (v) => v.toFixed(1);

/**
 * Shared plot geometry in 640×360 viewBox coordinates.
 * Fixed axes keep both tails (z ∈ [-4, 4]) and the top legend in view at desktop and 375 px phone widths.
 */
const PLOT = {
  x0: 66,
  x1: 620,
  y0: 304,
  y1: 52,
};

/** @param {number} z */
function pxX(z) {
  return PLOT.x0 + ((PLOT.x1 - PLOT.x0) * (z - Z_MIN)) / (Z_MAX - Z_MIN);
}

/** @param {number} d */
function pxY(d) {
  return PLOT.y0 + ((PLOT.y1 - PLOT.y0) * d) / D_MAX;
}

/**
 * Builds the stepped skyline SVG path for a pinned reference count so it stays
 * visually distinct (dashed outline) from the filled current bars on identical axes.
 * @param {number} refN
 */
export function steppedProfilePath(refN) {
  const { bars } = standardizedBars(refN);
  const visible = bars.filter((b) => b.z + b.width / 2 >= Z_MIN && b.z - b.width / 2 <= Z_MAX);
  if (!visible.length) return '';
  const parts = [];
  for (let i = 0; i < visible.length; i++) {
    const b = visible[i];
    const leftZ = Math.max(Z_MIN, b.z - b.width / 2);
    const rightZ = Math.min(Z_MAX, b.z + b.width / 2);
    const xL = pxX(leftZ);
    const xR = pxX(rightZ);
    const yTop = pxY(b.height);
    if (i === 0) {
      parts.push(`M${f1(xL)},${f1(PLOT.y0)} L${f1(xL)},${f1(yTop)}`);
    } else {
      parts.push(`L${f1(xL)},${f1(yTop)}`);
    }
    parts.push(`L${f1(xR)},${f1(yTop)}`);
    if (i === visible.length - 1) {
      parts.push(`L${f1(xR)},${f1(PLOT.y0)}`);
    }
  }
  return parts.join(' ');
}

/**
 * Normal density path over [Z_MIN, Z_MAX] on the fixed axes.
 */
export function normalCurvePath() {
  const steps = 160;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const z = Z_MIN + ((Z_MAX - Z_MIN) * i) / steps;
    pts.push(`${i === 0 ? 'M' : 'L'}${f1(pxX(z))},${f1(pxY(normalPdf(z)))}`);
  }
  return pts.join(' ');
}

/**
 * Pure SVG inner markup (gridlines, axes, ticks, legend, current bars, pinned outline, normal curve).
 * Uses only theme CSS variables so dark, light, and high-contrast themes remain readable.
 * @param {State} state
 * @returns {string}
 */
export function drawSvgInner(state) {
  const n = clampN(state.n);
  const { bars } = standardizedBars(n);
  const out = [];

  // Subtle horizontal gridlines + y-axis ticks (density scale 0..0.4).
  for (const d of [0, 0.1, 0.2, 0.3, 0.4]) {
    const y = pxY(d);
    if (d > 0) {
      out.push(`<line x1="${PLOT.x0}" y1="${f1(y)}" x2="${PLOT.x1}" y2="${f1(y)}" stroke="var(--line)" stroke-width="1" stroke-dasharray="3 4"/>`);
    }
    out.push(`<line x1="${PLOT.x0 - 5}" y1="${f1(y)}" x2="${PLOT.x0}" y2="${f1(y)}" stroke="var(--mute)" stroke-width="1"/>`);
    out.push(`<text x="${PLOT.x0 - 10}" y="${f1(y + 4)}" text-anchor="end" font-size="13" fill="var(--mute)">${d.toFixed(1)}</text>`);
  }

  // Vertical center guide at z = 0 and x-axis ticks -4..4.
  out.push(`<line x1="${f1(pxX(0))}" y1="${PLOT.y0}" x2="${f1(pxX(0))}" y2="${PLOT.y1}" stroke="var(--mute)" stroke-width="1" stroke-dasharray="3 4" opacity="0.5"/>`);
  for (let z = Z_MIN; z <= Z_MAX; z++) {
    const x = pxX(z);
    out.push(`<line x1="${f1(x)}" y1="${PLOT.y0}" x2="${f1(x)}" y2="${PLOT.y0 + 5}" stroke="var(--mute)" stroke-width="1"/>`);
    out.push(`<text x="${f1(x)}" y="${PLOT.y0 + 21}" text-anchor="middle" font-size="13" fill="var(--mute)">${z < 0 ? `−${Math.abs(z)}` : String(z)}</text>`);
  }

  // Axes spines + explicit axis labels (including what the vertical scale measures).
  out.push(`<line x1="${PLOT.x0}" y1="${PLOT.y0}" x2="${PLOT.x1}" y2="${PLOT.y0}" stroke="var(--mute)" stroke-width="1.4"/>`);
  out.push(`<line x1="${PLOT.x0}" y1="${PLOT.y0}" x2="${PLOT.x0}" y2="${PLOT.y1}" stroke="var(--mute)" stroke-width="1.4"/>`);
  out.push(`<text x="${f1((PLOT.x0 + PLOT.x1) / 2)}" y="${VIEW_H - 12}" text-anchor="middle" font-size="14" fill="var(--ink)">standardized score z = (Sₙ − n/2) / (½√n)</text>`);
  out.push(`<text x="18" y="${f1((PLOT.y0 + PLOT.y1) / 2)}" text-anchor="middle" font-size="13" fill="var(--ink)" transform="rotate(-90 18 ${f1((PLOT.y0 + PLOT.y1) / 2)})">density  P(Sₙ = k)·σ</text>`);

  // Exact current Binomial(n, 1/2) bars.
  const barGroup = [];
  for (const b of bars) {
    const leftZ = b.z - b.width / 2;
    const rightZ = b.z + b.width / 2;
    if (rightZ < Z_MIN || leftZ > Z_MAX) continue;
    const xL = pxX(Math.max(Z_MIN, leftZ));
    const xR = pxX(Math.min(Z_MAX, rightZ));
    const gapPx = Math.min(1.2, (xR - xL) * 0.12);
    const x = xL + gapPx / 2;
    const w = Math.max(1.2, xR - xL - gapPx);
    const y = pxY(b.height);
    const h = Math.max(0, PLOT.y0 - y);
    barGroup.push(`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="var(--cyan)" fill-opacity="0.48" stroke="var(--cyan)" stroke-width="1"/>`);
  }
  out.push(`<g data-layer="bars" data-n="${n}">${barGroup.join('')}</g>`);

  // Optional pinned reference count profile (dashed pink skyline on the same axes).
  if (state.refN !== null) {
    const r = clampN(state.refN);
    out.push(`<path data-layer="ref" data-ref-n="${r}" d="${steppedProfilePath(r)}" fill="none" stroke="var(--pink)" stroke-width="2.2" stroke-dasharray="6 4"/>`);
  }

  // Fixed standard normal density curve φ(z).
  out.push(`<path data-layer="normal" d="${normalCurvePath()}" fill="none" stroke="var(--yellow)" stroke-width="2.8"/>`);

  // Compact top-band legend inside the viewBox so both tails and legend always stay in view on phones.
  const legY = 24;
  out.push(`<g data-layer="legend" font-size="13" fill="var(--ink)">`);
  out.push(`<rect x="${PLOT.x0}" y="${legY - 10}" width="14" height="12" fill="var(--cyan)" fill-opacity="0.48" stroke="var(--cyan)" stroke-width="1.2"/>`);
  out.push(`<text x="${PLOT.x0 + 20}" y="${legY}">exact bars (n = ${n})</text>`);
  out.push(`<line x1="252" y1="${legY - 4}" x2="274" y2="${legY - 4}" stroke="var(--yellow)" stroke-width="2.8"/>`);
  out.push(`<text x="280" y="${legY}">normal density φ(z)</text>`);
  if (state.refN !== null) {
    const r = clampN(state.refN);
    out.push(`<line x1="454" y1="${legY - 4}" x2="476" y2="${legY - 4}" stroke="var(--pink)" stroke-width="2.2" stroke-dasharray="6 4"/>`);
    out.push(`<text x="482" y="${legY}">pinned (n₀ = ${r})</text>`);
  }
  out.push('</g>');

  return out.join('');
}

/**
 * Full accessible SVG markup for both static build-time rendering and live updates.
 * @param {State} state
 * @param {{ title: string, desc: string }} meta
 */
export function renderSvg(state, { title, desc }) {
  return `<svg class="mv-dml-svg" viewBox="0 0 ${VIEW_W} ${VIEW_H}" data-fit="whole" role="img">`
    + `<title>${title}</title><desc>${desc}</desc>`
    + `<g class="mv-dml-scene">${drawSvgInner(state)}</g></svg>`;
}
