// ABOUTME: Renderer for the boards of the page on permutation groups: the widget chrome, the static form (the opening state,
// ABOUTME: drawn by the scene the live figure uses) and the controls the module wires.
//
// No script: the template loads js/figures/group-cells.mjs on the page
// (it finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget } from '../_shared/static-figure.mjs';
import { draw, opening, readoutTeX, sizeOf } from '../../js/figures/group-cells-scene.mjs';

const DESC = {
  puzzle: 'Five numbered tiles in a row, and below them four buttons that turn all five or the first three tiles.',
  blocks: 'A hexagon whose corners can be chosen. If the chosen corners form a block, its images have their own colours.',
  fano: 'The Fano plane, seven points on seven lines. Each circle shows which point has gone to this place.',
  tree: 'A tree with seven nodes and eight numbered leaves. Each node swaps the two halves below it.',
};

export function renderMarkup(params) {
  const { widgetId: id, mode, title, hint } = params, [w, h] = sizeOf(mode), s = opening(mode);
  return figureWidget({
    widgetId: id,
    figure: 'group-cells',
    title,
    hint,
    boardClass: 'mv-table-board',
    board: `<svg viewBox="0 0 ${w} ${h}" role="img"><title>${escapeHtml(title)}</title><desc>${escapeHtml(DESC[mode])}</desc><g class="mv-cells">${draw(mode, s)}</g></svg>`,
    controls: [`<button type="button" id="${id}-reset">Reset</button>`, `<div class="mv-teach" id="${id}-teach" data-runtime="MVTeach"></div>`],
    readout: escapeHtml(readoutTeX(mode, s)),
  }).replace('data-figure="group-cells"', `data-figure="group-cells" data-mode="${mode}"`);
}

export function renderScript() {
  return '';
}
