// ABOUTME: The live boards of the online learning page: errors, outcomes and arms chosen by click or keyboard, one
// ABOUTME: slider, with goals from the shared teaching patterns (MVTeach); one module, a mode per widget (data-mode).
// @ts-check
//
// The page loads this module because a widget says
// data-figure="online-experts"; its markup comes from
// widgets/online-experts/index.mjs. The learner's rules and the picture are in
// online-experts-scene.mjs.

import { mountAll } from './mount.mjs';
import { setReadout } from './panels.mjs';
import { GOALS, draw as picture, neighbour, opening, pressed, readoutTeX } from './online-experts-scene.mjs';

/** @typedef {import('./online-experts-scene.mjs').Mode} Mode */
/** @typedef {import('./online-experts-scene.mjs').State} State */

const KEYS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** @param {HTMLElement} widget */
function mount(widget) {
  const mode = /** @type {Mode} */ (widget.dataset.mode), id = widget.id;
  const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
  const MVTeach = /** @type {any} */ (globalThis).MVTeach;
  if (!MVTeach) throw new Error('js/widget-teach.js is not loaded');
  const svg = /** @type {SVGSVGElement} */ (el('board').querySelector('svg')), shapes = /** @type {SVGGElement} */ (svg.querySelector('.mv-cells'));
  let state = opening(mode), focus = 0;
  /** @type {any} */ let goals = null;

  const node = (/** @type {number} */ k) => /** @type {SVGGElement | null} */ (shapes.querySelector(`[data-cell="${k}"]`));
  const cellOf = (/** @type {Event} */ e) => { const hit = /** @type {SVGGElement | null} */ (/** @type {SVGElement} */ (e.target).closest('[data-cell]')); return hit ? +(hit.dataset.cell ?? 0) : null; };
  function show() {
    const had = shapes.contains(document.activeElement);
    shapes.innerHTML = picture(mode, state, focus);
    if (had) node(focus)?.focus({ preventScroll: true });
    if (mode === 'hedge') { el('eta').value = String(state.eta); el('eta-v').textContent = state.eta.toFixed(1); }
    setReadout(el('out'), readoutTeX(mode, state));
  }
  /** @param {State} next */
  function change(next) { state = next; show(); goals?.update(); }

  svg.setAttribute('role', 'group');
  svg.addEventListener('click', (e) => { const k = cellOf(e); if (k === null) return; focus = k; change(pressed(mode, state, k)); });
  svg.addEventListener('focusin', (e) => { focus = cellOf(e) ?? focus; });
  svg.addEventListener('keydown', (e) => {
    const dir = KEYS[/** @type {keyof typeof KEYS} */ (e.key)];
    if (cellOf(e) === null) return;
    if (dir) {
      node(focus)?.setAttribute('tabindex', '-1');
      focus = neighbour(mode, focus, dir[0], dir[1]);
      node(focus)?.setAttribute('tabindex', '0');
      node(focus)?.focus({ preventScroll: true });
    } else if (e.key === 'Enter' || e.key === ' ') change(pressed(mode, state, focus));
    else return;
    e.preventDefault();
  });
  el('eta')?.addEventListener('input', () => change({ ...state, eta: +(+el('eta').value).toFixed(1) }));
  el('reset').addEventListener('click', () => change(opening(mode)));

  // A goal about arms starts from the same counts each time: its check is about the pulls made for it.
  const setup = mode === 'arms' ? () => { state = opening(mode); show(); } : undefined;
  goals = MVTeach.targets(el('teach'), { targets: GOALS[mode].map((g) => ({ ...g, setup })), state: () => state });
  widget.dataset.figureState = 'live';
  show();
}

mountAll('online-experts', mount);
