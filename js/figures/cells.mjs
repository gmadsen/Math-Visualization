// ABOUTME: The live half of a board made of cells the reader presses, in plain SVG: click, arrow keys, Enter and Space,
// ABOUTME: Reset, the readout and the goals (MVTeach). The figure's scene module says what a press does and draws the picture.
// @ts-check
//
// Used by js/figures/online-experts.mjs, sparse-cells.mjs and proof-cells.mjs. In the picture a button is a
// <g role="button" data-cell="k">; draw(mode, state, focus) puts the one the
// keyboard is at into the tab order. The static form is the same picture in
// <g class="mv-cells">.

import { mountAll, setReadout } from './mount.mjs';
import { wireRovingBoard } from './roving-board.mjs';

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
    let state = /** @type {any} */ (scene.opening(mode)), at = 0;
    /** @type {any} */ let goals = null;

    const board = wireRovingBoard(svg, shapes, {
      attr: 'cell',
      neighbour: (k, dx, dy) => scene.neighbour(mode, k, dx, dy, state),
      onActivate: (k) => change(scene.pressed(mode, state, k)),
      settle: scene.settle ? (k) => /** @type {NonNullable<CellScene<S>['settle']>} */ (scene.settle)(mode, state, k) : undefined,
    });

    function show() {
      board.render((focus) => scene.draw(mode, state, focus), el('reset'));
      if (slider) { el(slider.key).value = String(state[slider.key]); el(`${slider.key}-v`).textContent = state[slider.key].toFixed(slider.digits); }
      setReadout(el('out'), scene.readoutTeX(mode, state));
    }
    /** @param {S} next */
    function change(next) { state = next; show(); goals?.update(); }

    if (slider) el(slider.key).addEventListener('input', () => change({ ...state, [slider.key]: +(+el(slider.key).value).toFixed(slider.digits) }));
    el('reset').addEventListener('click', () => change(scene.opening(mode, at)));

    const setup = (/** @type {number} */ i) => (fresh.includes(mode) ? () => { at = i; state = scene.opening(mode, i); show(); } : undefined);
    goals = MVTeach.targets(el('teach'), { targets: scene.GOALS[mode].map((g, i) => ({ ...g, setup: setup(i) })), state: () => state });
    widget.dataset.figureState = 'live';
    show();
  });
}
