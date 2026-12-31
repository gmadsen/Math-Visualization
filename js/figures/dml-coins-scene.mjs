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

/** Live opening state: paused at n = 4 so gaps and discreteness are unmistakable. @type {State} */
export const START = { n: 4, refN: null };

/** Static / no-JS / reduced-motion comparison state: n = 40 bars over pinned n = 4 outline. @type {State} */
export const STATIC_STATE = { n: 40, refN: 4 };

export const PREDICTIONS = [
  { value: 'wider', label: 'They get wider and cover more of the axis' },
  { value: 'shift', label: 'Their middle moves slowly to the right' },
  { value: 'narrower', label: 'They get narrower and follow the curve' },
];

const INV_SQRT_2PI = 1 / Math.sqrt(2 * Math.PI);

/** @param {number} n */
export function clampN(n) {
  return Math.max(N_MIN, Math.min(N_MAX, Math.round(n)));
}

/** Standard normal density. @param {number} z */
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
 * and total bar area = 1, directly comparable to the normal density.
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
 * Maximum pointwise density gap max_k |P(S_n = k) * sigma - normalPdf(z_k)| across all k = 0..n.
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
  return 'narrower';
}

/** Width of one bar as text. @param {number} n */
const widthText = (n) => (2 / Math.sqrt(n)).toFixed(2);

/** @param {State} state */
export function predictionWhy(state) {
  const ref = clampN(state.refN ?? START.n);
  const cur = clampN(state.n);
  return `Each bar is $2/\\sqrt n$ wide: $${widthText(ref)}$ for $n=${ref}$ and $${widthText(cur)}$ for $n=${cur}$. So the steps get smaller. The mean stays $0$ and the total area stays $1$, so the bars don't move away.`;
}

/** Short readout: the width of the bars and their largest distance from the curve. @param {State} state */
export function readoutTeX(state) {
  const n = clampN(state.n);
  const first = `$n=${n}$ flips: each bar is $${widthText(n)}$ wide, and a height differs from the normal curve by at most $${maxDensityGap(n).toFixed(3)}$.`;
  if (state.refN === null) return first;
  const ref = clampN(state.refN);
  return `${first} Pinned, $n=${ref}$: $${widthText(ref)}$ wide, at most $${maxDensityGap(ref).toFixed(3)}$.`;
}

/** @param {number} v */
const f1 = (v) => v.toFixed(1);

/** @typedef {'wide' | 'narrow'} LayoutName */
/** @typedef {{ x0: number, x1: number, y0: number, y1: number }} Plot */

/** Two drawings of the same state: `narrow` is drawn at about one unit per pixel on a phone, so its text stays readable. */
const LAYOUTS = {
  wide: { w: 640, h: 360, px: 13, plot: { x0: 66, x1: 620, y0: 304, y1: 52 }, zStep: 1 },
  narrow: { w: 272, h: 322, px: 12, plot: { x0: 28, x1: 264, y0: 276, y1: 66 }, zStep: 2 },
};

/** @param {Plot} P @param {number} z */
const pxX = (P, z) => P.x0 + ((P.x1 - P.x0) * (z - Z_MIN)) / (Z_MAX - Z_MIN);

/** @param {Plot} P @param {number} d */
const pxY = (P, d) => P.y0 + ((P.y1 - P.y0) * d) / D_MAX;

/**
 * Builds the stepped skyline SVG path for a pinned reference count so it stays
 * visually distinct (dashed outline) from the filled current bars on identical axes.
 * @param {number} refN
 * @param {Plot} [PLOT]
 */
export function steppedProfilePath(refN, PLOT = LAYOUTS.wide.plot) {
  const { bars } = standardizedBars(refN);
  const visible = bars.filter((b) => b.z + b.width / 2 >= Z_MIN && b.z - b.width / 2 <= Z_MAX);
  if (!visible.length) return '';
  const parts = [];
  for (let i = 0; i < visible.length; i++) {
    const b = visible[i];
    const leftZ = Math.max(Z_MIN, b.z - b.width / 2);
    const rightZ = Math.min(Z_MAX, b.z + b.width / 2);
    const xL = pxX(PLOT, leftZ);
    const xR = pxX(PLOT, rightZ);
    const yTop = pxY(PLOT, b.height);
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
 * @param {Plot} [PLOT]
 */
export function normalCurvePath(PLOT = LAYOUTS.wide.plot) {
  const steps = 160;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const z = Z_MIN + ((Z_MAX - Z_MIN) * i) / steps;
    pts.push(`${i === 0 ? 'M' : 'L'}${f1(pxX(PLOT, z))},${f1(pxY(PLOT, normalPdf(z)))}`);
  }
  return pts.join(' ');
}

/**
 * Pure SVG inner markup (gridlines, axes, ticks, legend, current bars, pinned outline, normal curve).
 * Uses only theme CSS variables so dark, light, and high-contrast themes remain readable.
 * @param {State} state
 * @param {LayoutName} [layout]
 * @returns {string}
 */
export function drawSvgInner(state, layout = 'wide') {
  const L = LAYOUTS[layout];
  const PLOT = L.plot;
  const n = clampN(state.n);
  const { bars } = standardizedBars(n);
  const out = [];

  // Subtle horizontal gridlines + y-axis ticks (density scale 0..0.4).
  for (const d of [0, 0.1, 0.2, 0.3, 0.4]) {
    const y = pxY(PLOT, d);
    if (d > 0) {
      out.push(`<line x1="${PLOT.x0}" y1="${f1(y)}" x2="${PLOT.x1}" y2="${f1(y)}" stroke="var(--line)" stroke-width="1" stroke-dasharray="3 4"/>`);
    }
    out.push(`<line x1="${PLOT.x0 - 5}" y1="${f1(y)}" x2="${PLOT.x0}" y2="${f1(y)}" stroke="var(--mute)" stroke-width="1"/>`);
    out.push(`<text x="${PLOT.x0 - 10}" y="${f1(y + 4)}" text-anchor="end" font-size="${L.px}" fill="var(--mute)">${d.toFixed(1)}</text>`);
  }

  // Vertical center guide at z = 0 and x-axis ticks -4..4.
  out.push(`<line x1="${f1(pxX(PLOT, 0))}" y1="${PLOT.y0}" x2="${f1(pxX(PLOT, 0))}" y2="${PLOT.y1}" stroke="var(--mute)" stroke-width="1" stroke-dasharray="3 4" opacity="0.5"/>`);
  for (let z = Z_MIN; z <= Z_MAX; z += L.zStep) {
    const x = pxX(PLOT, z);
    out.push(`<line x1="${f1(x)}" y1="${PLOT.y0}" x2="${f1(x)}" y2="${PLOT.y0 + 5}" stroke="var(--mute)" stroke-width="1"/>`);
    out.push(`<text x="${f1(x)}" y="${PLOT.y0 + 21}" text-anchor="middle" font-size="${L.px}" fill="var(--mute)">${z < 0 ? `−${Math.abs(z)}` : String(z)}</text>`);
  }

  // Axes spines + explicit axis labels (including what the vertical scale measures).
  out.push(`<line x1="${PLOT.x0}" y1="${PLOT.y0}" x2="${PLOT.x1}" y2="${PLOT.y0}" stroke="var(--mute)" stroke-width="1.4"/>`);
  out.push(`<line x1="${PLOT.x0}" y1="${PLOT.y0}" x2="${PLOT.x0}" y2="${PLOT.y1}" stroke="var(--mute)" stroke-width="1.4"/>`);
  out.push(`<text x="${f1((PLOT.x0 + PLOT.x1) / 2)}" y="${L.h - 8}" text-anchor="middle" font-size="${L.px}" fill="var(--ink)">(heads − n/2) / (½√n)</text>`);
  out.push(layout === 'narrow'
    ? `<text x="${PLOT.x0 - 22}" y="${PLOT.y1 - 8}" font-size="${L.px}" fill="var(--ink)">density</text>`
    : `<text x="18" y="${f1((PLOT.y0 + PLOT.y1) / 2)}" text-anchor="middle" font-size="${L.px}" fill="var(--ink)" transform="rotate(-90 18 ${f1((PLOT.y0 + PLOT.y1) / 2)})">density</text>`);

  // Exact current Binomial(n, 1/2) bars.
  const barGroup = [];
  for (const b of bars) {
    const leftZ = b.z - b.width / 2;
    const rightZ = b.z + b.width / 2;
    if (rightZ < Z_MIN || leftZ > Z_MAX) continue;
    const xL = pxX(PLOT, Math.max(Z_MIN, leftZ));
    const xR = pxX(PLOT, Math.min(Z_MAX, rightZ));
    const gapPx = Math.min(1.2, (xR - xL) * 0.12);
    const x = xL + gapPx / 2;
    const w = Math.max(1.2, xR - xL - gapPx);
    const y = pxY(PLOT, b.height);
    const h = Math.max(0, PLOT.y0 - y);
    barGroup.push(`<rect x="${f1(x)}" y="${f1(y)}" width="${f1(w)}" height="${f1(h)}" fill="var(--cyan)" fill-opacity="0.48" stroke="var(--cyan)" stroke-width="1"/>`);
  }
  out.push(`<g data-layer="bars" data-n="${n}">${barGroup.join('')}</g>`);

  // Optional pinned reference count profile (dashed pink skyline on the same axes).
  if (state.refN !== null) {
    const r = clampN(state.refN);
    out.push(`<path data-layer="ref" data-ref-n="${r}" d="${steppedProfilePath(r, PLOT)}" fill="none" stroke="var(--pink)" stroke-width="2.2" stroke-dasharray="6 4"/>`);
  }

  // The normal density, which does not change.
  out.push(`<path data-layer="normal" d="${normalCurvePath(PLOT)}" fill="none" stroke="var(--yellow)" stroke-width="2.8"/>`);

  // Key above the plot: one row, or two on a phone.
  /** @param {number} x @param {number} y @param {string} text @param {string} mark */
  const key = (x, y, text, mark) => {
    out.push(`<g transform="translate(${x} ${y})">${mark}<text x="27" y="0">${text}</text></g>`);
  };
  const row = layout === 'narrow' ? 18 : 24;
  const [xBars, xCurve, xPin, yPin] = layout === 'narrow' ? [6, 124, 124, row + 20] : [PLOT.x0, 210, 380, row];
  out.push(`<g data-layer="legend" font-size="${L.px}" fill="var(--ink)">`);
  key(xBars, row, `${n} flips`, '<rect x="2" y="-10" width="16" height="12" fill="var(--cyan)" fill-opacity="0.48" stroke="var(--cyan)" stroke-width="1.2"/>');
  key(xCurve, row, 'normal density', '<line x1="0" y1="-4" x2="21" y2="-4" stroke="var(--yellow)" stroke-width="2.8"/>');
  if (state.refN !== null) {
    key(xPin, yPin, `pinned: ${clampN(state.refN)} flips`, '<line x1="0" y1="-4" x2="21" y2="-4" stroke="var(--pink)" stroke-width="2.2" stroke-dasharray="6 4"/>');
  }
  out.push('</g>');

  return out.join('');
}

/**
 * Both drawings for the page; css/figure.css shows the one that fits the screen.
 * @param {State} state
 * @param {{ title: string, desc: string }} meta
 */
export function renderSvg(state, { title, desc }) {
  return Object.entries(LAYOUTS).map(([name, L]) => (
    `<svg class="mv-dml-svg" data-layout="${name}" viewBox="0 0 ${L.w} ${L.h}" data-fit="whole" role="img">`
    + `<title>${title}</title><desc>${desc}</desc>`
    + `<g class="mv-dml-scene">${drawSvgInner(state, /** @type {LayoutName} */ (name))}</g></svg>`
  )).join('');
}
