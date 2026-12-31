// ABOUTME: Live 3D parallel-transport figure for differential-geometry w-hol (#849):
// ABOUTME: Three.js sphere beside a flat tangent-plane comparison, prediction-before-reveal, keyboard controls, and reduced-motion support.
// @ts-check

import { mountAll } from './board.mjs';
import { setReadout, startPanels } from './panels.mjs';
import {
  MARKS,
  POLE_VIEW,
  REACH,
  START,
  TICK_PX,
  VIEW,
  predictionAnswer,
  predictionWhy,
  readoutTeX,
  scene,
  solid,
} from './holonomy-sphere-scene.mjs';
import { startStage } from './stage.mjs';

const STEP = 0.05;
const DURATION_S = 5.5;

/** @param {HTMLElement} widget */
function mount(widget) {
  const id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const loopSel = /** @type {HTMLSelectElement} */ (el('loop'));
  const thetaField = /** @type {HTMLElement} */ (el('theta-field'));
  const thetaIn = /** @type {HTMLInputElement} */ (el('theta'));
  const thetaOut = /** @type {HTMLElement} */ (el('theta-v'));
  const tIn = /** @type {HTMLInputElement} */ (el('t'));
  const tOut = /** @type {HTMLElement} */ (el('t-v'));
  const playBtn = /** @type {HTMLButtonElement} */ (el('play'));
  const backBtn = /** @type {HTMLButtonElement} */ (el('back'));
  const fwdBtn = /** @type {HTMLButtonElement} */ (el('fwd'));
  const replayBtn = /** @type {HTMLButtonElement} */ (el('replay'));
  const teachHost = /** @type {HTMLElement | null} */ (el('teach'));

  /** @type {ReturnType<typeof startStage> | null} */
  let stage = null;
  let state = { ...START };
  let playing = false;
  let rafId = 0;
  let lastTs = 0;
  let visible = true;

  const prefersReducedMotion = () =>
    typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function syncControls() {
    thetaField.hidden = state.loop !== 'latitude';
    thetaIn.value = String(state.thetaDeg);
    thetaOut.textContent = `${state.thetaDeg}°`;
    const pct = Math.round(state.t * 100);
    tIn.value = String(pct);
    tOut.textContent = `${pct}%`;
    backBtn.disabled = state.t <= 0.001;
    fwdBtn.disabled = state.t >= 0.999;
    playBtn.textContent = playing ? 'Pause' : (state.t >= 0.999 ? 'Play again' : 'Play');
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

  function draw() {
    syncControls();
    redraw();
    stage?.draw();
    setReadout(el('out'), readoutTeX(state));
  }

  /** @param {number} nextT */
  function setProgress(nextT) {
    state = { ...state, t: Math.min(1, Math.max(0, nextT)) };
    draw();
  }

  /** @param {number} ts */
  function tick(ts) {
    if (!playing) return;
    if (!visible || document.hidden) {
      lastTs = 0;
      rafId = requestAnimationFrame(tick);
      return;
    }
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.1, (ts - lastTs) / 1000);
    lastTs = ts;
    const next = state.t + dt / DURATION_S;
    if (next >= 1) {
      state = { ...state, t: 1 };
      stopPlay();
      draw();
      return;
    }
    state = { ...state, t: next };
    draw();
    rafId = requestAnimationFrame(tick);
  }

  function togglePlay() {
    if (playing) {
      stopPlay();
      return;
    }
    if (prefersReducedMotion()) {
      // With reduced motion, jump directly to the end comparison without animation.
      setProgress(state.t >= 0.999 ? 0 : 1);
      return;
    }
    if (state.t >= 0.999) state = { ...state, t: 0 };
    playing = true;
    lastTs = 0;
    syncControls();
    rafId = requestAnimationFrame(tick);
  }

  const redraw = startPanels(el('board'), {
    title: widget.querySelector('.ttl')?.textContent || 'Parallel transport and holonomy on the sphere',
    description: 'Tangent plane at the starting point P comparing the initial arrow v₀ with the transported arrow v(t) and the swept holonomy angle.',
    marks: MARKS,
    tickPx: TICK_PX,
    scene: (w, h, measure) => scene(state, w, h, { measure }),
    moveTo: () => {},
    onKey: () => false,
    describe: () => `Tangent plane at P, progress ${Math.round(state.t * 100)} percent.`,
  });

  const flatOnly = (/** @type {unknown} */ err) => {
    widget.dataset.stage = 'none';
    console.info(`figure holonomy-sphere (#${id}): tangent-plane view only:`, err);
  };

  try {
    stage = startStage(el('stage'), {
      failed: flatOnly,
      label: 'Unit sphere with the chosen loop, initial vector v₀ at P, and the parallel-transported vector v(t).',
      solid: () => solid(state),
      view: VIEW,
      reach: REACH,
    });
  } catch (err) {
    flatOnly(err);
  }

  // Prediction panel (T1 commit-then-reveal) via MVTeach when available.
  const MVTeach = /** @type {any} */ (globalThis).MVTeach;
  /** @type {{ reset?: () => void } | null} */
  let predictor = null;
  if (MVTeach && teachHost) {
    predictor = MVTeach.commit(teachHost, {
      prompt: 'After carrying $v_0$ all the way around this loop, will it return pointing the same way?',
      options: [
        { value: 0, label: 'Same direction ($0^\\circ$)' },
        { value: 1, label: 'Rotated by a nonzero angle' },
        { value: 2, label: 'Reversed ($180^\\circ$)' },
      ],
      answer: () => predictionAnswer(state),
      explain: () => predictionWhy(state),
      onReveal: () => {
        stopPlay();
        setProgress(1);
      },
    });
  }

  loopSel.addEventListener('change', () => {
    stopPlay();
    state = { ...state, loop: /** @type {any} */ (loopSel.value), t: 0 };
    predictor?.reset?.();
    draw();
  });

  thetaIn.addEventListener('input', () => {
    stopPlay();
    state = { ...state, thetaDeg: +thetaIn.value, t: 0 };
    predictor?.reset?.();
    draw();
  });

  tIn.addEventListener('input', () => {
    stopPlay();
    setProgress(+tIn.value / 100);
  });

  backBtn.addEventListener('click', () => {
    stopPlay();
    setProgress(state.t - STEP);
  });

  fwdBtn.addEventListener('click', () => {
    stopPlay();
    setProgress(state.t + STEP);
  });

  playBtn.addEventListener('click', togglePlay);

  replayBtn.addEventListener('click', () => {
    // Replay keeps the chosen loop and colatitude θ₀, resetting only progress t.
    stopPlay();
    setProgress(0);
  });

  // Camera buttons move only the 3D viewpoint; progress t is untouched.
  for (const [part, view] of /** @type {[string, [number, number]][]} */ ([['pole-view', POLE_VIEW], ['home-view', VIEW]])) {
    el(part)?.addEventListener('click', () => stage?.look(...view));
  }

  // Suspend animation work offscreen or when the tab is hidden.
  if (typeof IntersectionObserver === 'function') {
    const io = new IntersectionObserver((entries) => {
      visible = entries.some((e) => e.isIntersecting);
      if (!visible) lastTs = 0;
    });
    io.observe(widget);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) lastTs = 0;
  });

  draw();
}

mountAll('holonomy-sphere', mount);
