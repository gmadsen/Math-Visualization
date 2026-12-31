// ABOUTME: Pure Fourier-series math and coordinated SVG scene builder for harmonic-analysis-fourier w-ha-series (#846):
// ABOUTME: partial sums, harmonic selection & muting, tip-to-tail rotating phasors, and coefficient bars on fixed axes.
// @ts-check

import { plotFrame } from './layout.mjs';

/** @typedef {'jump' | 'tent'} TargetKind */
/** @typedef {{ target: TargetKind, nTerms: number, selectedK: number, mutedKs: number[], phase: number }} State */
/** @typedef {{ k: number, coeff: number, value: number, vec: [number, number], muted: boolean, selected: boolean }} HarmonicTerm */

export const N_MIN = 1;
export const N_MAX = 8;
/** Shared unclamped half-range exceeding the max reachable m=8 arrow chain reach (sum c_k ≈ 2.574). */
export const Y_HALF = 2.7;

const PI = Math.PI;
const TAU = 2 * PI;

/** Live opening state: jump wave with 4 odd harmonics, k=1 selected, none muted, paused at x = 0.25. @type {State} */
export const START = {
  target: 'jump',
  nTerms: 4,
  selectedK: 1,
  mutedKs: [],
  phase: 0.25,
};

/** Static / no-JS comparison state: jump wave with k=1 muted so full vs. muted comparison is immediately visible. @type {State} */
export const STATIC_STATE = {
  target: 'jump',
  nTerms: 4,
  selectedK: 1,
  mutedKs: [1],
  phase: 0.25,
};

export const PREDICTIONS = [
  {
    value: 'smooth',
    label: 'The jump becomes a gentle slope, and the heights $1$ and $-1$ stay',
  },
  {
    value: 'flat',
    label: 'The heights near $1$ and $-1$ are lost, and quick ripples remain',
  },
  {
    value: 'shift',
    label: 'The whole curve moves up by the same amount and keeps its shape',
  },
];

/** @param {number} n */
export function clampTerms(n) {
  return Math.max(N_MIN, Math.min(N_MAX, Math.round(n)));
}

/** Wraps phase x into [-0.5, 0.5]. @param {number} x */
export function wrapPhase(x) {
  let u = ((x + 0.5) % 1 + 1) % 1 - 0.5;
  if (Object.is(u, -0)) u = 0;
  return u;
}

/** Odd harmonic numbers 1, 3, ..., 2m-1. @param {number} nTerms */
export function harmonicNumbers(nTerms) {
  const n = clampTerms(nTerms);
  return Array.from({ length: n }, (_, j) => 2 * j + 1);
}

/**
 * Normalizes state when m changes so selectedK always stays in range [1, 2m-1]
 * while reporting whether a previously selected or muted term fell outside the cutoff.
 * @param {State} state
 * @returns {{ state: State, clampedSelected: boolean, droppedMuted: number[] }}
 */
export function normalizeState(state) {
  const nTerms = clampTerms(state.nTerms);
  const maxK = 2 * nTerms - 1;
  const activeKs = harmonicNumbers(nTerms);
  const clampedSelected = !activeKs.includes(state.selectedK);
  const selectedK = clampedSelected ? maxK : state.selectedK;
  const uniqueMuted = [...new Set(state.mutedKs)].sort((a, b) => a - b);
  const droppedMuted = uniqueMuted.filter((k) => k > maxK);
  const mutedKs = uniqueMuted.filter((k) => activeKs.includes(k));
  return {
    state: {
      target: state.target === 'tent' ? 'tent' : 'jump',
      nTerms,
      selectedK,
      mutedKs,
      phase: Math.max(-0.5, Math.min(0.5, state.phase)),
    },
    clampedSelected,
    droppedMuted,
  };
}

/** Target periodic function f(x) of period 1 on [-0.5, 0.5]. @param {TargetKind} target @param {number} x */
export function targetValue(target, x) {
  const u = wrapPhase(x);
  if (target === 'tent') return 1 - 4 * Math.abs(u);
  if (Math.abs(u) < 1e-12 || Math.abs(Math.abs(u) - 0.5) < 1e-12) return 0;
  return u > 0 ? 1 : -1;
}

/** Exact Fourier coefficient c_k (> 0) for odd harmonic k. @param {TargetKind} target @param {number} k */
export function coeffOf(target, k) {
  return target === 'tent' ? 8 / (PI * PI * k * k) : 4 / (PI * k);
}

/** Value of harmonic k at phase x. @param {TargetKind} target @param {number} k @param {number} x */
export function harmonicValue(target, k, x) {
  const c = coeffOf(target, k);
  return target === 'tent' ? c * Math.cos(TAU * k * x) : c * Math.sin(TAU * k * x);
}

/**
 * 2D rotating phasor vector whose vertical (y) coordinate equals harmonicValue(target, k, x)
 * and whose Euclidean length equals coeffOf(target, k).
 * @param {TargetKind} target @param {number} k @param {number} x
 * @returns {[number, number]}
 */
export function phasorVector(target, k, x) {
  const c = coeffOf(target, k);
  const a = TAU * k * x;
  return target === 'tent'
    ? [-c * Math.sin(a), c * Math.cos(a)]
    : [c * Math.cos(a), c * Math.sin(a)];
}

/**
 * All active harmonics in 1..2m-1 evaluated at phase x, with selection and mute flags.
 * @param {State} rawState
 * @param {number} [x]
 * @returns {HarmonicTerm[]}
 */
export function termsAt(rawState, x = rawState.phase) {
  const { state } = normalizeState(rawState);
  const mutedSet = new Set(state.mutedKs);
  return harmonicNumbers(state.nTerms).map((k) => ({
    k,
    coeff: coeffOf(state.target, k),
    value: harmonicValue(state.target, k, x),
    vec: phasorVector(state.target, k, x),
    muted: mutedSet.has(k),
    selected: k === state.selectedK,
  }));
}

/** Full partial sum S_m(x) including all harmonics k = 1, 3, ..., 2m-1. @param {State} rawState @param {number} x */
export function fullSum(rawState, x) {
  const { state } = normalizeState(rawState);
  let s = 0;
  for (const k of harmonicNumbers(state.nTerms)) s += harmonicValue(state.target, k, x);
  return s;
}

/** Modified partial sum excluding muted harmonics. @param {State} rawState @param {number} x */
export function activeSum(rawState, x) {
  const { state } = normalizeState(rawState);
  const mutedSet = new Set(state.mutedKs);
  let s = 0;
  for (const k of harmonicNumbers(state.nTerms)) {
    if (!mutedSet.has(k)) s += harmonicValue(state.target, k, x);
  }
  return s;
}

/**
 * Exact L^2 mean square error ||f - S_active||_2^2 by Parseval orthogonality.
 * @param {State} rawState
 */
export function meanSquareError(rawState) {
  const { state } = normalizeState(rawState);
  const mutedSet = new Set(state.mutedKs);
  const totalEnergy = state.target === 'tent' ? 1 / 3 : 1;
  let captured = 0;
  for (const k of harmonicNumbers(state.nTerms)) {
    if (!mutedSet.has(k)) {
      const c = coeffOf(state.target, k);
      captured += 0.5 * c * c;
    }
  }
  return Math.max(0, totalEnergy - captured);
}

/** Tip-to-tail phasor chain points [[0,0], p1, ..., pM] for unmuted harmonics. @param {State} rawState */
export function phasorChain(rawState) {
  const terms = termsAt(rawState, rawState.phase);
  /** @type {{ k: number, from: [number, number], to: [number, number], selected: boolean, muted: boolean, coeff: number }[]} */
  const segs = [];
  let cx = 0;
  let cy = 0;
  for (const t of terms) {
    if (t.muted) {
      segs.push({
        k: t.k,
        from: [cx, cy],
        to: [cx + t.vec[0], cy + t.vec[1]],
        selected: t.selected,
        muted: true,
        coeff: t.coeff,
      });
    } else {
      const nx = cx + t.vec[0];
      const ny = cy + t.vec[1];
      segs.push({
        k: t.k,
        from: [cx, cy],
        to: [nx, ny],
        selected: t.selected,
        muted: false,
        coeff: t.coeff,
      });
      cx = nx;
      cy = ny;
    }
  }
  return { segs, tip: /** @type {[number, number]} */ ([cx, cy]) };
}

/** Human-readable expression label for a single harmonic chip. @param {TargetKind} target @param {number} k */
export function termFormulaText(target, k) {
  const freq = 2 * k;
  if (target === 'tent') {
    const frac = k === 1 ? '8/π²' : `8/(${k * k}π²)`;
    return `${frac} cos(${freq}πx)`;
  }
  const frac = k === 1 ? '4/π' : `4/(${k}π)`;
  return `${frac} sin(${freq}πx)`;
}

/** @returns {string} */
export function predictionAnswer() {
  return 'flat';
}

/** The jump with four terms at x = 1/4, with and without the term k = 1. */
export function predictionWhy() {
  const c1 = coeffOf('jump', 1);
  const all = /** @type {State} */ ({ ...START, mutedKs: [] });
  const without = /** @type {State} */ ({ ...START, mutedKs: [1] });
  return `The term with $k=1$ has the longest arrow, $c_1=4/\\pi\\approx${c1.toFixed(2)}$. At $x=\\frac14$ the sum falls from $${fullSum(all, 0.25).toFixed(2)}$ to $${activeSum(without, 0.25).toFixed(2)}$ without it, and the mean square error rises from $${meanSquareError(all).toFixed(2)}$ to $${meanSquareError(without).toFixed(2)}$. Only the faster waves are left.`;
}

/**
 * Concise KaTeX readout naming the selected term, the sum and the mean square error.
 * @param {State} rawState
 * @param {string} [cutoffNote]
 */
export function readoutTeX(rawState, cutoffNote = '') {
  const { state } = normalizeState(rawState);
  const k = state.selectedK;
  const x = state.phase.toFixed(2);
  const term = `Term $k=${k}$${state.mutedKs.includes(k) ? ' (muted)' : ''}: $c_{${k}}=${coeffOf(state.target, k).toFixed(3)}$, value $${signed(harmonicValue(state.target, k, state.phase))}$ at $x=${x}$.`;
  const full = signed(fullSum(state, state.phase));
  const sums = state.mutedKs.length
    ? `Sum without the muted terms $${signed(activeSum(state, state.phase))}$, sum of all ${state.nTerms} terms $${full}$`
    : `Sum of the first ${state.nTerms === 1 ? 'term' : `${state.nTerms} terms`} $${full}$`;
  return `${term} ${sums}; mean square error ${errorTeX(meanSquareError(state))}.${cutoffNote ? ` ${cutoffNote}` : ''}`;
}

/** The error with three decimals; a smaller one is not shown as zero. @param {number} v */
const errorTeX = (v) => (v < 0.001 ? 'less than $0.001$' : `$${v.toFixed(3)}$`);

/** Two decimals, and never −0.00. @param {number} v */
const signed = (v) => (Math.abs(v) < 0.005 ? '0.00' : v.toFixed(2));

/** @param {number} v */
const f1 = (v) => v.toFixed(1);

/** @param {string} t @param {number} px @returns {[number, number]} */
const estimateSize = (t, px) => [t.length * px * 0.62, px];

/** @typedef {'wide' | 'narrow'} LayoutName */

/**
 * Two drawings of the same state. Wide: wave and arrows side by side on one height scale, bars below.
 * Narrow (phones, drawn at about one unit per pixel so its text stays readable): bars, arrows, wave from
 * the top, so that the wave stands directly above the slider for x.
 */
const LAYOUTS = {
  wide: {
    w: 680,
    h: 420,
    wave: { left: 54, right: 274, top: 66, bottom: 144 },
    arrows: { left: 450, right: 20, top: 66, bottom: 144 },
    spec: { x0: 54, x1: 660, y0: 324, y1: 392, caption: 316 },
    legend: { x: 54, y: 22 },
    arrowsTitle: { x: 555, y: 42 },
  },
  narrow: {
    w: 272,
    h: 600,
    wave: { left: 26, right: 12, top: 398, bottom: 26 },
    arrows: { left: 52, right: 40, top: 142, bottom: 278 },
    spec: { x0: 2, x1: 270, y0: 24, y1: 82, caption: 14 },
    legend: { x: 4, y: 368 },
    arrowsTitle: { x: 142, y: 134 },
  },
};

/**
 * Shared plotFrame instances (from layout.mjs) for the wave and the arrows, both with y ∈ [-Y_HALF, Y_HALF]
 * and no clamping, so every reachable arrow chain stays inside its frame.
 * @param {LayoutName} [layout]
 */
export function plotFrames(layout = 'wide') {
  const L = LAYOUTS[layout];
  const wave = plotFrame({
    w: L.w, h: L.h, pad: L.wave, x: [-0.5, 0.5], y: [-Y_HALF, Y_HALF], tickPx: 12, measure: estimateSize,
  });
  const phasor = plotFrame({
    w: L.w, h: L.h, pad: L.arrows, x: [-Y_HALF, Y_HALF], y: [-Y_HALF, Y_HALF], tickPx: 12, measure: estimateSize,
  });
  return { wave, phasor };
}

const FRAMES = { wide: plotFrames('wide'), narrow: plotFrames('narrow') };

/** Pixel of a point of the wave plot (no clamping). @param {number} x @param {number} y @param {LayoutName} [layout] @returns {[number, number]} */
export function wavePointPx(x, y, layout = 'wide') {
  return FRAMES[layout].wave.px(x, y);
}

/** Pixel of a point of the arrow plot (no clamping). @param {number} vx @param {number} vy @param {LayoutName} [layout] @returns {[number, number]} */
export function phasorPointPx(vx, vy, layout = 'wide') {
  return FRAMES[layout].phasor.px(vx, vy);
}

/** Renders a plotFrame's spines, ticks, and tick labels cleanly with theme tokens. @param {ReturnType<typeof plotFrame>} frame */
function renderPlotFrameAxes(frame) {
  const parts = [];
  for (const [a, b] of frame.spines) {
    parts.push(`<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="var(--mute)" stroke-width="1"/>`);
  }
  for (const [a, b] of frame.ticks) {
    parts.push(`<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="var(--mute)" stroke-width="1"/>`);
  }
  for (const t of frame.tickLabels) {
    parts.push(`<text x="${f1(t.cx)}" y="${f1(t.cy + 4)}" text-anchor="middle" font-size="12" fill="var(--mute)">${t.text}</text>`);
  }
  return parts.join('');
}

/**
 * Pure SVG inner markup: wave, arrows end to end, coefficient bars and a key.
 * @param {State} rawState
 * @param {LayoutName} [layout]
 */
export function drawSvgInner(rawState, layout = 'wide') {
  const { state } = normalizeState(rawState);
  const L = LAYOUTS[layout];
  const SPEC = L.spec;
  const terms = termsAt(state, state.phase);
  const hasMuted = state.mutedKs.length > 0;
  const { wave, phasor } = FRAMES[layout];
  /** @type {(x: number, y: number) => [number, number]} */
  const waveAt = (x, y) => wavePointPx(x, y, layout);
  /** @type {(x: number, y: number) => [number, number]} */
  const arrowAt = (x, y) => phasorPointPx(x, y, layout);
  /** @param {(x: number) => number} fn */
  const curvePath = (fn, steps = 220) => {
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const x = -0.5 + i / steps;
      const [px, py] = waveAt(x, fn(x));
      pts.push(`${i === 0 ? 'M' : 'L'}${f1(px)},${f1(py)}`);
    }
    return pts.join(' ');
  };
  const wp = wave.plot;
  const pp = phasor.plot;
  const out = [];

  // 1. Key of the wave plot in two rows, and the title of the arrow plot.
  /** @param {number} dx @param {number} row @param {string} text @param {string} stroke */
  const key = (dx, row, text, stroke) => {
    const x = L.legend.x + dx;
    const y = L.legend.y + 20 * row;
    out.push(`<line x1="${x}" y1="${y - 4}" x2="${x + 20}" y2="${y - 4}" ${stroke}/><text x="${x + 25}" y="${y}">${text}</text>`);
  };
  out.push('<g data-layer="legend" font-size="12" fill="var(--ink)">');
  key(0, 0, hasMuted ? 'sum without muted terms' : `sum of the first ${state.nTerms === 1 ? 'term' : `${state.nTerms} terms`}`, 'stroke="var(--blue)" stroke-width="2.6"');
  key(182, 0, `the ${state.target}`, 'stroke="var(--mute)" stroke-width="2" opacity="0.55"');
  key(0, 1, `the term k = ${state.selectedK}`, 'stroke="var(--pink)" stroke-width="2.2" stroke-dasharray="4 3"');
  if (hasMuted) key(130, 1, `sum of all ${state.nTerms} terms`, 'stroke="var(--violet)" stroke-width="2" stroke-dasharray="6 4"');
  out.push(`<text x="${L.arrowsTitle.x}" y="${L.arrowsTitle.y}" text-anchor="middle">the arrows of the terms</text>`);
  out.push('</g>');

  // 2. Waveform frame & gridlines from shared plotFrame.
  out.push(`<rect x="${f1(wp.x)}" y="${f1(wp.y)}" width="${f1(wp.w)}" height="${f1(wp.h)}" fill="var(--inset)" stroke="var(--line)" stroke-width="1"/>`);
  for (const y of [-2, -1, 0, 1, 2]) {
    const [, py] = waveAt(0, y);
    out.push(`<line x1="${f1(wp.x)}" y1="${f1(py)}" x2="${f1(wp.x + wp.w)}" y2="${f1(py)}" stroke="var(--${y === 0 ? 'mute' : 'line'})" stroke-width="${y === 0 ? 1 : 0.75}"${y === 0 ? '' : ' stroke-dasharray="3 4"'}/>`);
  }
  const [xZero] = waveAt(0, 0);
  out.push(`<line x1="${f1(xZero)}" y1="${f1(wp.y)}" x2="${f1(xZero)}" y2="${f1(wp.y + wp.h)}" stroke="var(--line)" stroke-width="0.9"/>`);
  out.push(renderPlotFrameAxes(wave));

  // Target function reference curve f(x).
  if (state.target === 'jump') {
    const [xl, yNeg] = waveAt(-0.5, -1);
    const [xm, yPos] = waveAt(0, 1);
    const [xr] = waveAt(0.5, 1);
    out.push(`<path data-layer="target" d="M${f1(xl)},${f1(yNeg)} L${f1(xm)},${f1(yNeg)} M${f1(xm)},${f1(yPos)} L${f1(xr)},${f1(yPos)}" fill="none" stroke="var(--mute)" stroke-width="2" opacity="0.55"/>`);
  } else {
    out.push(`<path data-layer="target" d="${curvePath((x) => targetValue('tent', x), 120)}" fill="none" stroke="var(--mute)" stroke-width="2" opacity="0.55"/>`);
  }

  // Full unmuted partial sum (shown dashed whenever any term is muted so difference is obvious).
  if (hasMuted) {
    out.push(`<path data-layer="full-sum" d="${curvePath((x) => fullSum(state, x))}" fill="none" stroke="var(--violet)" stroke-width="2" stroke-dasharray="6 4"/>`);
  }

  // Selected harmonic individual wave contribution.
  const selMuted = state.mutedKs.includes(state.selectedK);
  out.push(`<path data-layer="selected-wave" data-k="${state.selectedK}" d="${curvePath((x) => harmonicValue(state.target, state.selectedK, x))}" fill="none" stroke="var(--pink)" stroke-width="2.1" stroke-dasharray="${selMuted ? '2 5' : '4 3'}" opacity="${selMuted ? 0.55 : 0.95}"/>`);

  // Active (possibly muted) partial sum.
  out.push(`<path data-layer="active-sum" d="${curvePath((x) => activeSum(state, x))}" fill="none" stroke="var(--blue)" stroke-width="2.6"/>`);

  // Phase cursor & coordinated markers.
  const [pxPhase, yAct] = waveAt(state.phase, activeSum(state, state.phase));
  const [, ySel] = waveAt(state.phase, harmonicValue(state.target, state.selectedK, state.phase));
  const { segs, tip } = phasorChain(state);
  const [tipX, tipY] = arrowAt(tip[0], tip[1]);

  out.push(`<line data-layer="phase-line" x1="${f1(pxPhase)}" y1="${f1(wp.y)}" x2="${f1(pxPhase)}" y2="${f1(wp.y + wp.h)}" stroke="var(--yellow)" stroke-width="1.6" stroke-dasharray="4 3"/>`);
  out.push(`<circle data-layer="selected-marker" cx="${f1(pxPhase)}" cy="${f1(ySel)}" r="4.5" fill="var(--panel)" stroke="var(--pink)" stroke-width="2.2"/>`);
  out.push(`<circle data-layer="sum-marker" cx="${f1(pxPhase)}" cy="${f1(yAct)}" r="5.5" fill="var(--yellow)" stroke="var(--panel)" stroke-width="1.6"/>`);

  // 3. Rotating phasor panel (right side, 1:1 scale from shared plotFrame).
  const [pOriginX, pOriginY] = arrowAt(0, 0);
  out.push(`<rect x="${f1(pp.x)}" y="${f1(pp.y)}" width="${f1(pp.w)}" height="${f1(pp.h)}" fill="var(--inset)" stroke="var(--line)" stroke-width="1"/>`);
  out.push(`<line x1="${f1(pp.x)}" y1="${f1(pOriginY)}" x2="${f1(pp.x + pp.w)}" y2="${f1(pOriginY)}" stroke="var(--line)" stroke-width="0.9"/>`);
  out.push(`<line x1="${f1(pOriginX)}" y1="${f1(pp.y)}" x2="${f1(pOriginX)}" y2="${f1(pp.y + pp.h)}" stroke="var(--line)" stroke-width="0.9"/>`);
  out.push(renderPlotFrameAxes(phasor));

  // The end of the arrows is as high as the sum: one line across both plots, or on a phone one to each axis.
  if (layout === 'narrow') {
    for (const [x0, x1, y] of [[wp.x, pxPhase, yAct], [pp.x, tipX, tipY]]) {
      out.push(`<line data-layer="sync-guide" x1="${f1(x0)}" y1="${f1(y)}" x2="${f1(x1)}" y2="${f1(y)}" stroke="var(--yellow)" stroke-width="1.4" stroke-dasharray="3 3"/>`);
    }
  } else out.push(`<line data-layer="sync-guide" x1="${f1(pxPhase)}" y1="${f1(yAct)}" x2="${f1(tipX)}" y2="${f1(tipY)}" stroke="var(--yellow)" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.8"/>`);

  const phasorOut = [];
  for (const s of segs) {
    const [x1, y1] = arrowAt(s.from[0], s.from[1]);
    const [x2, y2] = arrowAt(s.to[0], s.to[1]);
    const r = s.coeff * phasor.kx;
    const stroke = s.selected ? 'var(--pink)' : 'var(--blue)';
    const dash = s.muted ? ' stroke-dasharray="4 3"' : '';
    const op = s.muted ? '0.5' : (s.selected ? '1' : '0.78');
    // Draw carrier circle for selected harmonic (and subtle circle for unmuted ones).
    if (!s.muted || s.selected) {
      phasorOut.push(`<circle cx="${f1(x1)}" cy="${f1(y1)}" r="${f1(r)}" fill="none" stroke="${s.selected ? 'var(--pink)' : 'var(--line)'}" stroke-width="${s.selected ? 1.4 : 0.8}"${s.selected ? ' stroke-dasharray="3 3"' : ''}/>`);
    }
    phasorOut.push(`<line data-phasor-k="${s.k}" x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${stroke}" stroke-width="${s.selected ? 2.8 : 1.8}"${dash} opacity="${op}"/>`);
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (!s.selected && len > 9) {
      const [ux, uy] = [(x2 - x1) / len, (y2 - y1) / len];
      phasorOut.push(`<path d="M${f1(x2)},${f1(y2)} L${f1(x2 - 7 * ux - 3.5 * uy)},${f1(y2 - 7 * uy + 3.5 * ux)} L${f1(x2 - 7 * ux + 3.5 * uy)},${f1(y2 - 7 * uy - 3.5 * ux)} Z" fill="${stroke}" opacity="${op}"/>`);
    }
    if (s.selected) {
      phasorOut.push(`<circle cx="${f1(x2)}" cy="${f1(y2)}" r="4" fill="var(--panel)" stroke="var(--pink)" stroke-width="2"/>`);
    }
  }
  phasorOut.push(`<circle data-layer="phasor-tip" cx="${f1(tipX)}" cy="${f1(tipY)}" r="5.5" fill="var(--yellow)" stroke="var(--panel)" stroke-width="1.6"/>`);
  out.push(`<g data-layer="phasors">${phasorOut.join('')}</g>`);

  // 4. Bottom coefficient spectrum bar strip (non-colour cues: ▲ selected marker, × muted mark & dashed bar).
  out.push(`<text x="${SPEC.x0}" y="${SPEC.caption}" font-size="12" fill="var(--ink)">the numbers cₖ (▲ selected, × muted)</text>`);
  out.push(`<line x1="${SPEC.x0}" y1="${SPEC.y1}" x2="${SPEC.x1}" y2="${SPEC.y1}" stroke="var(--mute)" stroke-width="1"/>`);
  const slotW = (SPEC.x1 - SPEC.x0) / N_MAX;
  const maxC = coeffOf(state.target, 1);
  const specH = SPEC.y1 - SPEC.y0 - 6;
  const barsOut = [];
  for (let i = 0; i < terms.length; i++) {
    const t = terms[i];
    const cx = SPEC.x0 + slotW * (i + 0.5);
    const bw = Math.min(44, slotW * 0.58);
    const bh = Math.max(0.5, (t.coeff / maxC) * specH);
    const yTop = SPEC.y1 - bh;
    const fill = t.muted ? 'none' : (t.selected ? 'var(--pink)' : 'var(--blue)');
    const stroke = t.selected ? 'var(--pink)' : 'var(--blue)';
    const dash = t.muted ? ' stroke-dasharray="4 3"' : '';
    const sw = t.selected ? 2.4 : 1.3;
    barsOut.push(`<rect data-spec-k="${t.k}" data-selected="${t.selected}" data-muted="${t.muted}" x="${f1(cx - bw / 2)}" y="${f1(yTop)}" width="${f1(bw)}" height="${f1(bh)}" fill="${fill}" fill-opacity="${t.muted ? 0 : (t.selected ? 0.65 : 0.38)}" stroke="${stroke}" stroke-width="${sw}"${dash}/>`);
    const marks = `${t.selected ? '▲' : ''}${t.muted ? '×' : ''}`;
    const tag = layout === 'narrow' ? `${i === 0 ? 'k=' : ''}${t.k}` : `${marks} k=${t.k}`;
    if (layout === 'narrow' && marks) barsOut.push(`<text x="${f1(cx)}" y="${SPEC.y1 + 29}" text-anchor="middle" font-size="12" fill="var(--ink)">${marks}</text>`);
    barsOut.push(`<text x="${f1(cx)}" y="${SPEC.y1 + 16}" text-anchor="middle" font-size="12" font-weight="${t.selected ? '700' : '400'}" fill="${t.selected ? 'var(--ink)' : 'var(--mute)'}">${tag}</text>`);
  }
  out.push(`<g data-layer="spectrum">${barsOut.join('')}</g>`);

  return out.join('');
}

/**
 * Both drawings for the page; css/figure.css shows the one that fits the screen.
 * @param {State} state
 * @param {{ title: string, desc: string }} meta
 */
export function renderSvg(state, { title, desc }) {
  return Object.entries(LAYOUTS).map(([name, L]) => (
    `<svg class="mv-fourier-svg" data-layout="${name}" viewBox="0 0 ${L.w} ${L.h}" data-fit="whole" role="img">`
    + `<title>${title}</title><desc>${desc}</desc>`
    + `<g class="mv-fourier-scene">${drawSvgInner(state, /** @type {LayoutName} */ (name))}</g></svg>`
  )).join('');
}
