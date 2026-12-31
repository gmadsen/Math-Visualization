// ABOUTME: Live controller for harmonic-analysis-fourier w-ha-series (#846):
// ABOUTME: harmonic selection & muting with non-color cues, synchronized phase scrub & rotating phasors, MVTeach prediction.
// @ts-check

import { mountAll } from './mount.mjs';
import {
  N_MAX,
  N_MIN,
  PREDICTIONS,
  START,
  coeffOf,
  drawSvgInner,
  harmonicNumbers,
  normalizeState,
  predictionAnswer,
  predictionWhy,
  readoutTeX,
  termFormulaText,
  wrapPhase,
} from './fourier-harmonics-scene.mjs';

/** Seconds per full period x ∈ [-0.5, 0.5] during continuous phase playback. */
const PERIOD_S = 6.0;

/** @param {HTMLElement | null} out @param {string} tex */
function setReadout(out, tex) {
  if (!out) return;
  const setMath = /** @type {any} */ (globalThis).setMathHTML;
  if (typeof setMath === 'function') setMath(out, tex);
  else out.textContent = tex;
}

/** @param {HTMLElement} widget */
export function mountFourierHarmonics(widget) {
  if (widget.dataset.figureState === 'live') return;
  const id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const board = /** @type {HTMLElement} */ (el('board'));
  const drawings = [...board.querySelectorAll('.mv-fourier-svg')].map((svg) => ({
    layout: /** @type {import('./fourier-harmonics-scene.mjs').LayoutName} */ (/** @type {SVGElement} */ (svg).dataset.layout),
    scene: /** @type {SVGGElement} */ (svg.querySelector('.mv-fourier-scene')),
    desc: /** @type {SVGDescElement} */ (svg.querySelector('desc')),
  }));
  const targetGroup = /** @type {HTMLElement} */ (el('target'));
  const termsIn = /** @type {HTMLInputElement} */ (el('n'));
  const termsVal = /** @type {HTMLElement} */ (el('n-v'));
  const phaseIn = /** @type {HTMLInputElement} */ (el('phase'));
  const phaseVal = /** @type {HTMLElement} */ (el('phase-v'));
  const playBtn = /** @type {HTMLButtonElement} */ (el('play'));
  const muteBtn = /** @type {HTMLButtonElement} */ (el('mute'));
  const restoreBtn = /** @type {HTMLButtonElement} */ (el('restore'));
  const resetBtn = /** @type {HTMLButtonElement} */ (el('reset'));
  const exprHost = /** @type {HTMLElement} */ (el('expr'));
  const outEl = /** @type {HTMLElement} */ (el('out'));
  const teachHost = /** @type {HTMLElement | null} */ (el('teach'));

  /** @type {import('./fourier-harmonics-scene.mjs').State} */
  let state = { ...START, mutedKs: [...START.mutedKs] };
  let cutoffNote = '';
  let playing = false;
  let rafId = 0;
  let lastTs = 0;

  const prefersReducedMotion = () =>
    typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function renderExpression() {
    const ks = harmonicNumbers(state.nTerms);
    const mutedSet = new Set(state.mutedKs);
    const activeEl = /** @type {any} */ (document.activeElement);
    const focusedK = activeEl && activeEl.dataset && exprHost.contains(activeEl)
      ? Number(activeEl.dataset.k || 0)
      : 0;
    exprHost.innerHTML = '';
    ks.forEach((k, idx) => {
      if (idx > 0) {
        const plus = document.createElement('span');
        plus.className = 'mv-harm-op';
        plus.setAttribute('aria-hidden', 'true');
        plus.textContent = '+';
        exprHost.appendChild(plus);
      }
      const btn = document.createElement('button');
      const isSelected = k === state.selectedK;
      const isMuted = mutedSet.has(k);
      btn.type = 'button';
      btn.className = 'mv-harm-term' + (isSelected ? ' is-selected' : '') + (isMuted ? ' is-muted' : '');
      btn.dataset.k = String(k);
      btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
      const prefix = isSelected ? '▸ ' : '';
      const suffix = isMuted ? ' (muted)' : '';
      btn.textContent = `${prefix}${termFormulaText(state.target, k)}${suffix}`;
      btn.title = `Term k = ${k}, c_${k} = ${coeffOf(state.target, k).toFixed(3)}${isMuted ? ' (muted)' : ''}`;
      btn.addEventListener('click', () => {
        stopPlay();
        cutoffNote = '';
        state = { ...state, selectedK: k };
        draw();
      });
      exprHost.appendChild(btn);
    });
    if (focusedK) {
      const targetBtn = /** @type {HTMLButtonElement | null} */ (
        exprHost.querySelector(`button[data-k="${focusedK}"]`)
        || exprHost.querySelector(`button[data-k="${state.selectedK}"]`)
      );
      targetBtn?.focus({ preventScroll: true });
    }
  }

  function syncControls() {
    for (const btn of targetGroup.querySelectorAll('button[data-v]')) {
      const active = /** @type {HTMLElement} */ (btn).dataset.v === state.target;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    termsIn.min = String(N_MIN);
    termsIn.max = String(N_MAX);
    termsIn.value = String(state.nTerms);
    termsVal.textContent = `${state.nTerms} (up to k = ${2 * state.nTerms - 1})`;
    phaseIn.value = String(Math.round((state.phase + 0.5) * 100));
    phaseVal.textContent = `x = ${state.phase.toFixed(2)}`;
    playBtn.textContent = playing ? 'Pause' : 'Play';
    playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    const selMuted = state.mutedKs.includes(state.selectedK);
    muteBtn.textContent = selMuted ? `Restore k = ${state.selectedK}` : `Mute k = ${state.selectedK}`;
    muteBtn.setAttribute('aria-pressed', selMuted ? 'true' : 'false');
    restoreBtn.hidden = state.mutedKs.length === 0;
    restoreBtn.disabled = state.mutedKs.length === 0;
  }

  function draw() {
    const muted = state.mutedKs.length ? `, without the terms k=${state.mutedKs.join(', ')}` : '';
    const text = `Sum of the first ${state.nTerms} terms for the ${state.target}${muted}. The term k=${state.selectedK} is highlighted, and the arrows of the terms stand end to end for x=${state.phase.toFixed(2)}.`;
    for (const { layout, scene, desc } of drawings) {
      scene.innerHTML = drawSvgInner(state, layout);
      desc.textContent = text;
    }
    renderExpression();
    syncControls();
    setReadout(outEl, readoutTeX(state, cutoffNote));
  }

  function stopPlay() {
    playing = false;
    lastTs = 0;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    syncControls();
  }

  /** @param {number} ts */
  function tick(ts) {
    if (!playing) return;
    if (document.hidden) {
      stopPlay();
      return;
    }
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.1, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    state = { ...state, phase: wrapPhase(state.phase + dt / PERIOD_S) };
    draw();
    rafId = requestAnimationFrame(tick);
  }

  function togglePlay() {
    if (playing) {
      stopPlay();
      return;
    }
    if (prefersReducedMotion()) {
      // With reduced motion, advance phase in crisp quarter-quarter stills without animation.
      state = { ...state, phase: wrapPhase(state.phase + 0.125) };
      draw();
      return;
    }
    playing = true;
    lastTs = 0;
    syncControls();
    rafId = requestAnimationFrame(tick);
  }

  // Prediction panel (commit-then-reveal) via MVTeach when available.
  const MVTeach = /** @type {any} */ (globalThis).MVTeach;
  /** @type {{ reset?: () => void } | null} */
  let predictor = null;
  if (MVTeach && teachHost) {
    predictor = MVTeach.commit(teachHost, {
      prompt: 'Take the jump with $m=4$ terms. What happens to the sum if you mute the term with $k=1$?',
      options: PREDICTIONS,
      answer: () => predictionAnswer(),
      explain: () => predictionWhy(),
      onReveal: () => {
        stopPlay();
        cutoffNote = '';
        state = {
          ...state,
          target: 'jump',
          nTerms: 4,
          selectedK: 1,
          mutedKs: [1],
        };
        draw();
      },
    });
  }

  targetGroup.addEventListener('click', (e) => {
    const t = /** @type {any} */ (e.target);
    const btn = /** @type {HTMLElement | null} */ (t && typeof t.closest === 'function' ? t.closest('button[data-v]') : null);
    if (!btn || !btn.dataset.v) return;
    stopPlay();
    cutoffNote = '';
    state = { ...state, target: /** @type {'jump' | 'tent'} */ (btn.dataset.v) };
    draw();
  });

  termsIn.addEventListener('input', () => {
    const nextN = Number(termsIn.value);
    const prevSelected = state.selectedK;
    stopPlay();
    const norm = normalizeState({ ...state, nTerms: nextN });
    state = norm.state;
    const notes = [];
    if (norm.clampedSelected) notes.push(`The term $k=${prevSelected}$ is no longer in the sum, so $k=${state.selectedK}$ is selected.`);
    if (norm.droppedMuted.length) notes.push(`$k=${norm.droppedMuted.join(',')}$ was muted and is no longer in the sum.`);
    cutoffNote = notes.join(' ');
    draw();
  });

  phaseIn.addEventListener('input', () => {
    const nextPhase = Number(phaseIn.value) / 100 - 0.5;
    stopPlay();
    state = { ...state, phase: Math.max(-0.5, Math.min(0.5, nextPhase)) };
    draw();
  });

  playBtn.addEventListener('click', togglePlay);

  muteBtn.addEventListener('click', () => {
    stopPlay();
    cutoffNote = '';
    const k = state.selectedK;
    const has = state.mutedKs.includes(k);
    const mutedKs = has
      ? state.mutedKs.filter((m) => m !== k)
      : [...state.mutedKs, k].sort((a, b) => a - b);
    state = { ...state, mutedKs };
    draw();
  });

  restoreBtn.addEventListener('click', () => {
    const focused = document.activeElement === restoreBtn;
    stopPlay();
    cutoffNote = '';
    state = { ...state, mutedKs: [] };
    draw();
    if (focused) muteBtn.focus({ preventScroll: true });
  });

  resetBtn.addEventListener('click', () => {
    stopPlay();
    cutoffNote = '';
    state = { ...START, mutedKs: [...START.mutedKs] };
    predictor?.reset?.();
    draw();
  });

  if (typeof IntersectionObserver === 'function') {
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting) && playing) stopPlay();
    });
    io.observe(widget);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) stopPlay();
  });

  widget.dataset.figureState = 'live';
  draw();
}

mountAll('fourier-harmonics', mountFourierHarmonics);
