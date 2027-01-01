// ABOUTME: Single source of CSS theme-token references for geometry, annotations, and attempt feedback (#637 item 12).
// ABOUTME: Consumed by live figures (js/figures/), static SVG builders (widgets/_shared/), and palette/grayscale audits.
// @ts-check

/** The seven named accent tokens (prose names them literally; hues are verified by test-colour-schemes.mjs). */
export const ACCENTS = /** @type {const} */ (['yellow', 'orange', 'pink', 'green', 'cyan', 'blue', 'violet']);

/**
 * CSS custom property reference for any palette or role token name (with or without leading `--`).
 * @param {string} name
 */
export const paint = (name) => `var(--${name.replace(/^--/, '')})`;

/**
 * Accent text readable on the panel in every theme (AGENTS.md § House conventions → SVG).
 * Uses `--accent-text-mix` so light mode pulls bright hues toward `--ink`.
 * @param {string} hue
 */
export const accentText = (hue) => `color-mix(in srgb, ${paint(hue)} var(--accent-text-mix), var(--ink))`;

/**
 * Translucent wash of a named accent over `base` (default `transparent`).
 * @param {string} hue @param {number} [pct] @param {string} [base]
 */
export const wash = (hue, pct = 18, base = 'transparent') => `color-mix(in srgb, ${paint(hue)} ${pct}%, ${base})`;

/** Shared geometry tokens for axes, grids, surfaces, and borders. */
export const GEOMETRY = Object.freeze({
  axis: 'var(--mute)',
  zeroLine: 'var(--line)',
  border: 'var(--line)',
  surface: 'var(--panel)',
  surfaceAlt: 'var(--panel2)',
  inset: 'var(--inset)',
  gridRe: 'color-mix(in srgb, var(--blue) 60%, var(--panel))',
  gridIm: 'color-mix(in srgb, var(--violet) 60%, var(--panel))',
});

/** Shared annotation tokens for labels, headings, muted ticks, halos, and text over fills. */
export const ANNOTATIONS = Object.freeze({
  ink: 'var(--ink)',
  heading: 'var(--heading)',
  mute: 'var(--mute)',
  halo: 'var(--panel)',
  onAccent: 'var(--on-accent)',
  readout: 'var(--readout-ink)',
});

/**
 * Shared attempt-feedback tokens pairing semantic CSS colour roles with redundant
 * non-colour discriminators (`symbol`, `borderStyle`, `dash`) so a correct attempt
 * and an incorrect attempt remain unmistakable in grayscale and under CVD.
 */
export const FEEDBACK = Object.freeze({
  correct: Object.freeze({
    stroke: 'var(--green)',
    bg: 'var(--ok-bg)',
    ink: 'var(--ok-ink)',
    soft: 'var(--green-soft)',
    borderStyle: 'solid',
    dash: '',
    symbol: '✓',
  }),
  incorrect: Object.freeze({
    stroke: 'var(--pink)',
    bg: 'var(--bad-bg)',
    ink: 'var(--bad-ink)',
    soft: 'var(--pink-soft)',
    borderStyle: 'dashed',
    dash: '5 3',
    symbol: '✗',
  }),
  picked: Object.freeze({
    stroke: 'var(--yellow)',
    bg: 'var(--tint-yellow)',
    ink: 'var(--ink)',
    soft: 'var(--yellow-soft)',
    borderStyle: 'solid',
    dash: '',
    symbol: '●',
  }),
  neutral: Object.freeze({
    stroke: 'var(--line)',
    bg: 'var(--panel2)',
    ink: 'var(--ink)',
    soft: 'var(--mute)',
    borderStyle: 'solid',
    dash: '',
    symbol: '',
  }),
});

/** Every CSS custom property referenced by GEOMETRY, ANNOTATIONS, FEEDBACK, and ACCENTS. */
export const THEME_TOKEN_NAMES = Object.freeze([
  '--bg',
  '--panel',
  '--panel2',
  '--inset',
  '--line',
  '--ink',
  '--heading',
  '--mute',
  '--on-accent',
  '--readout-ink',
  '--accent-text-mix',
  '--ok-bg',
  '--ok-ink',
  '--bad-bg',
  '--bad-ink',
  '--green-soft',
  '--pink-soft',
  '--yellow-soft',
  '--tint-yellow',
  ...ACCENTS.map((a) => `--${a}`),
]);
