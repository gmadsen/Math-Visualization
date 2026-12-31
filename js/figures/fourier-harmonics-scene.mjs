// ABOUTME: Pure Fourier-series math and coordinated SVG scene builder for harmonic-analysis-fourier w-ha-series (#846):
// ABOUTME: partial sums, harmonic selection & muting, tip-to-tail rotating phasors, and coefficient bars on fixed axes.
// @ts-check

import { plotFrame } from './layout.mjs';

/** @typedef {'jump' | 'tent'} TargetKind */
/** @typedef {{ target: TargetKind, nTerms: number, selectedK: number, mutedKs: number[], phase: number }} State */
/** @typedef {{ k: number, coeff: number, value: number, vec: [number, number], muted: boolean, selected: boolean }} HarmonicTerm */

export const N_MIN = 1;
export const N_MAX = 8;
export const VIEW_W = 680;
export const VIEW_H = 390;
/** Shared unclamped half-range exceeding the max reachable N=8 phasor chain reach (sum c_k ≈ 2.574). */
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
    value: 'flat',
    label: 'The broad $\\pm 1$ plateaus collapse toward $0$, leaving rapid ripples around the jump',
  },
  {
    value: 'smooth',
    label: 'The jump becomes smooth while the $\\pm 1$ plateaus stay at height $1$',
  },
  {
    value: 'shift',
    label: 'The entire wave shifts upward without changing shape',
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

/** Odd harmonic numbers 1, 3, ..., 2N-1. @param {number} nTerms */
export function harmonicNumbers(nTerms) {
  const n = clampTerms(nTerms);
  return Array.from({ length: n }, (_, j) => 2 * j + 1);
}

/**
 * Normalizes state when N changes so selectedK always stays in range [1, 2N-1]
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
 * All active harmonics in 1..2N-1 evaluated at phase x, with selection and mute flags.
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

/** Full partial sum S_N(x) including all harmonics k = 1, 3, ..., 2N-1. @param {State} rawState @param {number} x */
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

/** @param {State} rawState */
export function predictionWhy(rawState) {
  const c1 = coeffOf('jump', 1);
  const share = (0.5 * c1 * c1 * 100).toFixed(1);
  const curErr = meanSquareError({ ...rawState, target: 'jump', nTerms: 4, mutedKs: [1] }).toFixed(3);
  return `The fundamental $k=1$ carries $${share}\\%$ of the jump’s $L^2$ energy ($c_1 = 4/\\pi \\approx ${c1.toFixed(2)}$): muting it collapses the $\\pm 1$ plateaus and lifts the mean-square error to $${curErr}$, leaving only the higher odd ripples.`;
}

/**
 * Concise KaTeX readout (< 40 words) naming the selected harmonic's coefficient,
 * contribution at current phase x, full vs. active sum, and Parseval L^2 error.
 * @param {State} rawState
 * @param {string} [cutoffNote]
 */
export function readoutTeX(rawState, cutoffNote = '') {
  const { state } = normalizeState(rawState);
  const k = state.selectedK;
  const c = coeffOf(state.target, k);
  const contrib = harmonicValue(state.target, k, state.phase);
  const full = fullSum(state, state.phase);
  const act = activeSum(state, state.phase);
  const mse = meanSquareError(state);
  const muted = state.mutedKs.includes(k);
  const note = cutoffNote ? ` ${cutoffNote}` : '';
  if (state.mutedKs.length > 0) {
    return `Selected $k=${k}$ (${muted ? 'muted' : 'active'}, $c_{${k}}=${c.toFixed(3)}$, value $${contrib.toFixed(2)}$ at $x=${state.phase.toFixed(2)}$): active sum $${act.toFixed(2)}$ vs. full $${full.toFixed(2)}$, mean-square error $${mse.toFixed(3)}$.${note}`;
  }
  return `Selected $k=${k}$ ($c_{${k}}=${c.toFixed(3)}$, term $${contrib.toFixed(2)}$ at $x=${state.phase.toFixed(2)}$): partial sum $S_{${state.nTerms}}(x)=${full.toFixed(2)}$, mean-square error $${mse.toFixed(3)}$.${note}`;
}

/** @param {number} v */
const f1 = (v) => v.toFixed(1);

const SPEC = { x0: 54, x1: 660, y0: 294, y1: 362 };

/** @param {string} t @param {number} px @returns {[number, number]} */
const estimateSize = (t, px) => [t.length * px * 0.62, px];

/**
 * Shared plotFrame instances (from layout.mjs) for the waveform and 1:1 rotating phasor plane.
 * Both share identical top/bottom padding and y ∈ [-Y_HALF, Y_HALF] with zero clamping so
 * horizontal sync is exact and every reachable N <= 8 phasor chain stays inside its frame.
 */
export function plotFrames() {
  const wave = plotFrame({
    w: VIEW_W,
    h: VIEW_H,
    pad: { left: 54, right: 274, top: 46, bottom: 134 },
    x: [-0.5, 0.5],
    y: [-Y_HALF, Y_HALF],
    tickPx: 12,
    measure: estimateSize,
  });
  const phasor = plotFrame({
    w: VIEW_W,
    h: VIEW_H,
    pad: { left: 450, right: 20, top: 46, bottom: 134 },
    x: [-Y_HALF, Y_HALF],
    y: [-Y_HALF, Y_HALF],
    tickPx: 12,
    measure: estimateSize,
  });
  return { wave, phasor };
}

const FRAMES = plotFrames();

/** Pure affine pixel coordinate on the waveform plot (no value clamping). @param {number} x @param {number} y @returns {[number, number]} */
export function wavePointPx(x, y) {
  return FRAMES.wave.px(x, y);
}

/** Pure affine pixel coordinate on the 1:1 rotating phasor plot (no value clamping). @param {number} vx @param {number} vy @returns {[number, number]} */
export function phasorPointPx(vx, vy) {
  return FRAMES.phasor.px(vx, vy);
}

/** @param {(x: number) => number} fn @param {number} [a] @param {number} [b] @param {number} [steps] */
function curvePath(fn, a = -0.5, b = 0.5, steps = 220) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const x = a + ((b - a) * i) / steps;
    const [px, py] = wavePointPx(x, fn(x));
    pts.push(`${i === 0 ? 'M' : 'L'}${f1(px)},${f1(py)}`);
  }
  return pts.join(' ');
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
 * Pure SVG inner markup drawing coordinated waveform, tip-to-tail rotating phasors,
 * horizontal sync guide, coefficient spectrum bars, and inline legend.
 * @param {State} rawState
 */
export function drawSvgInner(rawState) {
  const { state } = normalizeState(rawState);
  const terms = termsAt(state, state.phase);
  const hasMuted = state.mutedKs.length > 0;
  const { wave, phasor } = FRAMES;
  const wp = wave.plot;
  const pp = phasor.plot;
  const phasorCx = pp.x + pp.w / 2;
  const out = [];

  // 1. Top legend band inside viewBox (fits phone cleanly).
  const legY = 22;
  out.push(`<g data-layer="legend" font-size="13" fill="var(--ink)">`);
  out.push(`<line x1="${wp.x}" y1="${legY - 4}" x2="${wp.x + 20}" y2="${legY - 4}" stroke="var(--blue)" stroke-width="2.6"/>`);
  out.push(`<text x="${wp.x + 26}" y="${legY}">${hasMuted ? 'muted sum' : 'partial sum'}</text>`);
  if (hasMuted) {
    out.push(`<line x1="176" y1="${legY - 4}" x2="196" y2="${legY - 4}" stroke="var(--violet)" stroke-width="2" stroke-dasharray="6 4"/>`);
    out.push(`<text x="202" y="${legY}">full sum</text>`);
  }
  const selLegX = hasMuted ? 280 : 186;
  out.push(`<line x1="${selLegX}" y1="${legY - 4}" x2="${selLegX + 20}" y2="${legY - 4}" stroke="var(--pink)" stroke-width="2.2" stroke-dasharray="4 3"/>`);
  out.push(`<text x="${selLegX + 26}" y="${legY}">selected k = ${state.selectedK}</text>`);
  out.push(`<text x="${f1(phasorCx)}" y="${legY}" text-anchor="middle" fill="var(--mute)">rotating phasors (y = sum)</text>`);
  out.push('</g>');

  // 2. Waveform frame & gridlines from shared plotFrame.
  out.push(`<rect x="${f1(wp.x)}" y="${f1(wp.y)}" width="${f1(wp.w)}" height="${f1(wp.h)}" fill="var(--inset)" stroke="var(--line)" stroke-width="1"/>`);
  for (const y of [-2, -1, 0, 1, 2]) {
    const [, py] = wavePointPx(0, y);
    out.push(`<line x1="${f1(wp.x)}" y1="${f1(py)}" x2="${f1(wp.x + wp.w)}" y2="${f1(py)}" stroke="var(--${y === 0 ? 'mute' : 'line'})" stroke-width="${y === 0 ? 1 : 0.75}"${y === 0 ? '' : ' stroke-dasharray="3 4"'}/>`);
  }
  const [xZero] = wavePointPx(0, 0);
  out.push(`<line x1="${f1(xZero)}" y1="${f1(wp.y)}" x2="${f1(xZero)}" y2="${f1(wp.y + wp.h)}" stroke="var(--line)" stroke-width="0.9"/>`);
  out.push(renderPlotFrameAxes(wave));

  // Target function reference curve f(x).
  if (state.target === 'jump') {
    const [xl, yNeg] = wavePointPx(-0.5, -1);
    const [xm, yPos] = wavePointPx(0, 1);
    const [xr] = wavePointPx(0.5, 1);
    out.push(`<path data-layer="target" d="M${f1(xl)},${f1(yNeg)} L${f1(xm)},${f1(yNeg)} M${f1(xm)},${f1(yPos)} L${f1(xr)},${f1(yPos)}" fill="none" stroke="var(--mute)" stroke-width="2" opacity="0.55"/>`);
  } else {
    out.push(`<path data-layer="target" d="${curvePath((x) => targetValue('tent', x), -0.5, 0.5, 120)}" fill="none" stroke="var(--mute)" stroke-width="2" opacity="0.55"/>`);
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
  const [pxPhase, yAct] = wavePointPx(state.phase, activeSum(state, state.phase));
  const [, ySel] = wavePointPx(state.phase, harmonicValue(state.target, state.selectedK, state.phase));
  const { segs, tip } = phasorChain(state);
  const [tipX, tipY] = phasorPointPx(tip[0], tip[1]);

  out.push(`<line data-layer="phase-line" x1="${f1(pxPhase)}" y1="${f1(wp.y)}" x2="${f1(pxPhase)}" y2="${f1(wp.y + wp.h)}" stroke="var(--yellow)" stroke-width="1.6" stroke-dasharray="4 3"/>`);
  // Horizontal alignment link connecting waveform marker to phasor chain tip (same affine y!).
  out.push(`<line data-layer="sync-guide" x1="${f1(pxPhase)}" y1="${f1(yAct)}" x2="${f1(tipX)}" y2="${f1(tipY)}" stroke="var(--yellow)" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.8"/>`);
  out.push(`<circle data-layer="selected-marker" cx="${f1(pxPhase)}" cy="${f1(ySel)}" r="4.5" fill="var(--panel)" stroke="var(--pink)" stroke-width="2.2"/>`);
  out.push(`<circle data-layer="sum-marker" cx="${f1(pxPhase)}" cy="${f1(yAct)}" r="5.5" fill="var(--yellow)" stroke="var(--panel)" stroke-width="1.6"/>`);

  // 3. Rotating phasor panel (right side, 1:1 scale from shared plotFrame).
  const [pOriginX, pOriginY] = phasorPointPx(0, 0);
  out.push(`<rect x="${f1(pp.x)}" y="${f1(pp.y)}" width="${f1(pp.w)}" height="${f1(pp.h)}" fill="var(--inset)" stroke="var(--line)" stroke-width="1"/>`);
  out.push(`<line x1="${f1(pp.x)}" y1="${f1(pOriginY)}" x2="${f1(pp.x + pp.w)}" y2="${f1(pOriginY)}" stroke="var(--line)" stroke-width="0.9"/>`);
  out.push(`<line x1="${f1(pOriginX)}" y1="${f1(pp.y)}" x2="${f1(pOriginX)}" y2="${f1(pp.y + pp.h)}" stroke="var(--line)" stroke-width="0.9"/>`);
  out.push(renderPlotFrameAxes(phasor));

  const phasorOut = [];
  for (const s of segs) {
    const [x1, y1] = phasorPointPx(s.from[0], s.from[1]);
    const [x2, y2] = phasorPointPx(s.to[0], s.to[1]);
    const r = s.coeff * phasor.kx;
    const stroke = s.selected ? 'var(--pink)' : 'var(--blue)';
    const dash = s.muted ? ' stroke-dasharray="4 3"' : '';
    const op = s.muted ? '0.5' : (s.selected ? '1' : '0.78');
    // Draw carrier circle for selected harmonic (and subtle circle for unmuted ones).
    if (!s.muted || s.selected) {
      phasorOut.push(`<circle cx="${f1(x1)}" cy="${f1(y1)}" r="${f1(r)}" fill="none" stroke="${s.selected ? 'var(--pink)' : 'var(--line)'}" stroke-width="${s.selected ? 1.4 : 0.8}"${s.selected ? ' stroke-dasharray="3 3"' : ''}/>`);
    }
    phasorOut.push(`<line data-phasor-k="${s.k}" x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${stroke}" stroke-width="${s.selected ? 2.8 : 1.8}"${dash} opacity="${op}"/>`);
    if (s.selected) {
      phasorOut.push(`<circle cx="${f1(x2)}" cy="${f1(y2)}" r="4" fill="var(--panel)" stroke="var(--pink)" stroke-width="2"/>`);
    }
  }
  phasorOut.push(`<circle data-layer="phasor-tip" cx="${f1(tipX)}" cy="${f1(tipY)}" r="5.5" fill="var(--yellow)" stroke="var(--panel)" stroke-width="1.6"/>`);
  out.push(`<g data-layer="phasors">${phasorOut.join('')}</g>`);

  // 4. Bottom coefficient spectrum bar strip (non-colour cues: ▲ selected marker, × muted mark & dashed bar).
  out.push(`<text x="${SPEC.x0}" y="${SPEC.y0 - 8}" font-size="12" fill="var(--mute)">Harmonic coefficients cₖ (▲ selected, × muted)</text>`);
  out.push(`<line x1="${SPEC.x0}" y1="${SPEC.y1}" x2="${SPEC.x1}" y2="${SPEC.y1}" stroke="var(--mute)" stroke-width="1"/>`);
  const slotW = (SPEC.x1 - SPEC.x0) / N_MAX;
  const maxC = coeffOf(state.target, 1);
  const specH = SPEC.y1 - SPEC.y0 - 6;
  const barsOut = [];
  for (let i = 0; i < terms.length; i++) {
    const t = terms[i];
    const cx = SPEC.x0 + slotW * (i + 0.5);
    const bw = Math.min(44, slotW * 0.58);
    const bh = Math.max(4, (t.coeff / maxC) * specH);
    const yTop = SPEC.y1 - bh;
    const fill = t.muted ? 'none' : (t.selected ? 'var(--pink)' : 'var(--blue)');
    const stroke = t.selected ? 'var(--pink)' : 'var(--blue)';
    const dash = t.muted ? ' stroke-dasharray="4 3"' : '';
    const sw = t.selected ? 2.4 : 1.3;
    barsOut.push(`<rect data-spec-k="${t.k}" data-selected="${t.selected}" data-muted="${t.muted}" x="${f1(cx - bw / 2)}" y="${f1(yTop)}" width="${f1(bw)}" height="${f1(bh)}" fill="${fill}" fill-opacity="${t.muted ? 0 : (t.selected ? 0.65 : 0.38)}" stroke="${stroke}" stroke-width="${sw}"${dash}/>`);
    const tag = `${t.selected ? '▲' : ''}${t.muted ? '×' : ''} k=${t.k}`;
    barsOut.push(`<text x="${f1(cx)}" y="${SPEC.y1 + 16}" text-anchor="middle" font-size="12" font-weight="${t.selected ? '700' : '400'}" fill="${t.selected ? 'var(--ink)' : 'var(--mute)'}">${tag}</text>`);
  }
  out.push(`<g data-layer="spectrum">${barsOut.join('')}</g>`);

  return out.join('');
}

/**
 * Complete accessible SVG markup for build-time static fallback and live mount.
 * @param {State} state
 * @param {{ title: string, desc: string }} meta
 */
export function renderSvg(state, { title, desc }) {
  return `<svg class="mv-fourier-svg" viewBox="0 0 ${VIEW_W} ${VIEW_H}" data-fit="whole" role="img">`
    + `<title>${title}</title><desc>${desc}</desc>`
    + `<g class="mv-fourier-scene">${drawSvgInner(state)}</g></svg>`;
}
