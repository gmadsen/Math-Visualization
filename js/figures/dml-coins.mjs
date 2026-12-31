// ABOUTME: Live controller for probability-theory w-dml (#848): discrete flip-count stepping,
// ABOUTME: pinned reference comparison, elapsed-time playback pausing offscreen, prediction, and reduced-motion support.
// @ts-check

import { mountAll } from './mount.mjs';
import {
  N_MAX,
  N_MIN,
  PREDICTIONS,
  START,
  STATIC_STATE,
  clampN,
  drawSvgInner,
  predictionAnswer,
  predictionWhy,
  readoutTeX,
} from './dml-coins-scene.mjs';

/** Elapsed milliseconds per discrete flip-count increment during playback. */
const STEP_MS = 220;

/** @param {HTMLElement | null} out @param {string} tex */
function setReadout(out, tex) {
  if (!out) return;
  const setMath = /** @type {any} */ (globalThis).setMathHTML;
  if (typeof setMath === 'function') setMath(out, tex);
  else out.textContent = tex;
}

/** @param {HTMLElement} widget */
export function mountDmlCoins(widget) {
  if (widget.dataset.figureState === 'live') return;
  const id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const board = /** @type {HTMLElement} */ (el('board'));
  const drawings = [...board.querySelectorAll('.mv-dml-svg')].map((svg) => ({
    layout: /** @type {import('./dml-coins-scene.mjs').LayoutName} */ (/** @type {SVGElement} */ (svg).dataset.layout),
    scene: /** @type {SVGGElement} */ (svg.querySelector('.mv-dml-scene')),
    desc: /** @type {SVGDescElement} */ (svg.querySelector('desc')),
  }));
  const prevBtn = /** @type {HTMLButtonElement} */ (el('prev'));
  const playBtn = /** @type {HTMLButtonElement} */ (el('play'));
  const nextBtn = /** @type {HTMLButtonElement} */ (el('next'));
  const resetBtn = /** @type {HTMLButtonElement} */ (el('reset'));
  const pinBtn = /** @type {HTMLButtonElement} */ (el('pin'));
  const unpinBtn = /** @type {HTMLButtonElement} */ (el('unpin'));
  const scrubIn = /** @type {HTMLInputElement} */ (el('scrub'));
  const scrubVal = /** @type {HTMLElement} */ (el('n-v'));
  const outEl = /** @type {HTMLElement} */ (el('out'));
  const teachHost = /** @type {HTMLElement | null} */ (el('teach'));

  /** @type {import('./dml-coins-scene.mjs').State} */
  let state = { ...START };
  let playing = false;
  let rafId = 0;
  let lastTs = 0;
  let accumMs = 0;

  const prefersReducedMotion = () =>
    typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function syncControls() {
    scrubIn.value = String(state.n);
    scrubVal.textContent = `${state.n} / ${N_MAX}`;
    prevBtn.disabled = state.n <= N_MIN;
    nextBtn.disabled = state.n >= N_MAX;
    playBtn.textContent = playing ? 'Pause' : (state.n >= N_MAX ? 'Play again' : 'Play');
    playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    pinBtn.textContent = state.refN === state.n ? `Pinned n = ${state.n}` : `Pin n = ${state.n}`;
    pinBtn.disabled = state.refN === state.n;
    unpinBtn.hidden = state.refN === null;
    unpinBtn.disabled = state.refN === null;
  }

  function draw() {
    const pinned = state.refN === null ? '' : `, the outline for ${state.refN} flips`;
    const text = `Bars for the scaled number of heads in ${state.n} fair flips${pinned}, and the normal density, on the axis from -4 to 4.`;
    for (const { layout, scene, desc } of drawings) {
      scene.innerHTML = drawSvgInner(state, layout);
      desc.textContent = text;
    }
    syncControls();
    setReadout(outEl, readoutTeX(state));
  }

  function stopPlay() {
    playing = false;
    lastTs = 0;
    accumMs = 0;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    syncControls();
  }

  /** @param {number} nextN */
  function setCount(nextN) {
    state = { ...state, n: clampN(nextN) };
    draw();
  }

  /** @param {number} ts */
  function tick(ts) {
    if (!playing) return;
    if (document.hidden) {
      stopPlay();
      return;
    }
    if (!lastTs) lastTs = ts;
    const dt = Math.min(250, Math.max(0, ts - lastTs));
    lastTs = ts;
    accumMs += dt;
    if (accumMs >= STEP_MS) {
      const steps = Math.floor(accumMs / STEP_MS);
      accumMs -= steps * STEP_MS;
      const nextN = Math.min(N_MAX, state.n + steps);
      state = { ...state, n: nextN };
      if (nextN >= N_MAX) {
        stopPlay();
        draw();
        return;
      }
      draw();
    }
    rafId = requestAnimationFrame(tick);
  }

  function togglePlay() {
    if (playing) {
      stopPlay();
      return;
    }
    if (prefersReducedMotion()) {
      // Without motion, show a still comparison of pinned small n against N_MAX.
      if (state.n >= N_MAX) {
        state = { n: START.n, refN: state.refN ?? START.n };
      } else {
        state = { n: STATIC_STATE.n, refN: state.refN ?? state.n };
      }
      draw();
      return;
    }
    if (state.n >= N_MAX) state = { ...state, n: N_MIN };
    playing = true;
    lastTs = 0;
    accumMs = 0;
    syncControls();
    rafId = requestAnimationFrame(tick);
  }

  // Prediction panel (commit-then-reveal) via MVTeach when available.
  const MVTeach = /** @type {any} */ (globalThis).MVTeach;
  /** @type {{ reset?: () => void } | null} */
  let predictor = null;
  if (MVTeach && teachHost) {
    predictor = MVTeach.commit(teachHost, {
      prompt: 'The number of flips grows from $n=4$ to $n=40$. What happens to the bars?',
      options: PREDICTIONS,
      answer: () => predictionAnswer(),
      explain: () => predictionWhy({ n: STATIC_STATE.n, refN: START.n }),
      onReveal: () => {
        stopPlay();
        state = { n: STATIC_STATE.n, refN: START.n };
        draw();
      },
    });
  }

  prevBtn.addEventListener('click', () => {
    const focused = document.activeElement === prevBtn;
    stopPlay();
    setCount(state.n - 1);
    if (focused && prevBtn.disabled) nextBtn.focus({ preventScroll: true });
  });

  nextBtn.addEventListener('click', () => {
    const focused = document.activeElement === nextBtn;
    stopPlay();
    setCount(state.n + 1);
    if (focused && nextBtn.disabled) prevBtn.focus({ preventScroll: true });
  });

  playBtn.addEventListener('click', togglePlay);

  scrubIn.addEventListener('input', () => {
    const nextN = Number(scrubIn.value);
    stopPlay();
    setCount(nextN);
  });

  pinBtn.addEventListener('click', () => {
    const focused = document.activeElement === pinBtn;
    state = { ...state, refN: state.n };
    draw();
    if (focused) unpinBtn.focus({ preventScroll: true });
  });

  unpinBtn.addEventListener('click', () => {
    const focused = document.activeElement === unpinBtn;
    state = { ...state, refN: null };
    draw();
    if (focused) pinBtn.focus({ preventScroll: true });
  });

  resetBtn.addEventListener('click', () => {
    stopPlay();
    state = { ...START };
    predictor?.reset?.();
    draw();
  });

  // Stop playback when the widget scrolls out of view or the tab is hidden.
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

mountAll('dml-coins', mountDmlCoins);
