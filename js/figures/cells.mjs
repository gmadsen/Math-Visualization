// ABOUTME: The live half of a board made of cells the reader presses, in plain SVG: click, arrow keys, Enter and Space,
// ABOUTME: Reset, the readout and the goals (MVTeach). The figure's scene module says what a press does and draws the picture.
// @ts-check
//
// Used by js/figures/online-experts.mjs, sparse-cells.mjs and proof-cells.mjs. In the picture a button is a
// <g role="button" data-cell="k">; draw(mode, state, focus) puts the one the
// keyboard is at into the tab order. The static form is the same picture in
// <g class="mv-cells">.

import { mountAll } from './mount.mjs';
import { setReadout } from './panels.mjs';

/**
 * @template S
 * @typedef {object} CellScene
 * @property {(mode: any, goal?: number) => S} opening  the first state, of a goal for the modes in `fresh`
 * @property {(mode: any, s: S, k: number) => S} pressed  the state after button k
 * @property {(mode: any, k: number, dx: number, dy: number, s: S) => number} neighbour
 * @property {(mode: any, s: S, k: number) => number} [settle]  the button to go to when button k may be gone; -1 if none is left
 * @property {(mode: any, s: S, focus?: number | null) => string} draw
 * @property {(mode: any, s: S) => string} readoutTeX
 * @property {Record<string, any[]>} GOALS
 */

const KEYS = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/**
 * Makes every widget with data-figure="<name>" live.
 * @template S
 * @param {string} name @param {CellScene<S>} scene
 * @param {{ sliders?: Record<string, { key: string, digits: number }>, fresh?: string[] }} [opts]  `sliders`: the state a mode's slider sets; `fresh`: modes whose goals each start from the opening state
 */
export function mountCells(name, scene, { sliders = {}, fresh = [] } = {}) {
  mountAll(name, (/** @type {HTMLElement} */ widget) => {
    const mode = widget.dataset.mode ?? '', id = widget.id, slider = sliders[mode];
    const el = (/** @type {string} */ part) => /** @type {any} */ (document.getElementById(`${id}-${part}`));
    const MVTeach = /** @type {any} */ (globalThis).MVTeach;
    if (!MVTeach) throw new Error('js/widget-teach.js is not loaded');
    const svg = /** @type {SVGSVGElement} */ (el('board').querySelector('svg')), shapes = /** @type {SVGGElement} */ (svg.querySelector('.mv-cells'));
    let state = /** @type {any} */ (scene.opening(mode)), focus = 0, at = 0;
    /** @type {any} */ let goals = null;

    const node = (/** @type {number} */ k) => /** @type {SVGGElement | null} */ (shapes.querySelector(`[data-cell="${k}"]`));
    const cellOf = (/** @type {Event} */ e) => { const hit = /** @type {SVGGElement | null} */ (/** @type {SVGElement} */ (e.target).closest('[data-cell]')); return hit ? +(hit.dataset.cell ?? 0) : null; };
    function show() {
      const had = shapes.contains(document.activeElement);
      focus = scene.settle?.(mode, state, focus) ?? focus;
      shapes.innerHTML = scene.draw(mode, state, focus);
      if (had) (node(focus) ?? el('reset')).focus({ preventScroll: true });
      if (slider) { el(slider.key).value = String(state[slider.key]); el(`${slider.key}-v`).textContent = state[slider.key].toFixed(slider.digits); }
      setReadout(el('out'), scene.readoutTeX(mode, state));
    }
    /** @param {S} next */
    function change(next) { state = next; show(); goals?.update(); }

    svg.setAttribute('role', 'group');
    svg.addEventListener('click', (e) => { const k = cellOf(e); if (k === null) return; focus = k; change(scene.pressed(mode, state, k)); });
    svg.addEventListener('focusin', (e) => { focus = cellOf(e) ?? focus; });
    svg.addEventListener('keydown', (e) => {
      const dir = KEYS[/** @type {keyof typeof KEYS} */ (e.key)];
      if (cellOf(e) === null) return;
      if (dir) {
        node(focus)?.setAttribute('tabindex', '-1');
        focus = scene.neighbour(mode, focus, dir[0], dir[1], state);
        node(focus)?.setAttribute('tabindex', '0');
        node(focus)?.focus({ preventScroll: true });
      } else if (e.key === 'Enter' || e.key === ' ') change(scene.pressed(mode, state, focus));
      else return;
      e.preventDefault();
    });
    if (slider) el(slider.key).addEventListener('input', () => change({ ...state, [slider.key]: +(+el(slider.key).value).toFixed(slider.digits) }));
    el('reset').addEventListener('click', () => change(scene.opening(mode, at)));

    const setup = (/** @type {number} */ i) => (fresh.includes(mode) ? () => { at = i; state = scene.opening(mode, i); show(); } : undefined);
    goals = MVTeach.targets(el('teach'), { targets: scene.GOALS[mode].map((g, i) => ({ ...g, setup: setup(i) })), state: () => state });
    widget.dataset.figureState = 'live';
    show();
  });
}
