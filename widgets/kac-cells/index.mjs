// ABOUTME: Renderer for the boards of the conformal field theory page: the widget chrome, the static form (the opening state,
// ABOUTME: drawn by the scene the live figure uses) and the controls the module wires.
//
// No script: the template loads js/figures/kac-cells.mjs on the page
// (it finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget } from '../_shared/static-figure.mjs';
import { draw, opening, readoutTeX, sizeOf } from '../../js/figures/kac-cells-scene.mjs';

const DESC = {
  weights: 'A table with a weight in each cell, for one of four models.',
  product: 'A table with a weight in each cell. Two fields are chosen, and the fields in their product are shaded.',
};

export function renderMarkup(params) {
  const { widgetId: id, mode, title, hint } = params, [w, h] = sizeOf(mode), s = opening(mode);
  return figureWidget({
    widgetId: id,
    figure: 'kac-cells',
    title,
    hint,
    boardClass: 'mv-table-board',
    board: `<svg viewBox="0 0 ${w} ${h}" role="img"><title>${escapeHtml(title)}</title><desc>${escapeHtml(DESC[mode])}</desc><g class="mv-cells">${draw(mode, s)}</g></svg>`,
    controls: [`<button type="button" id="${id}-reset">Reset</button>`, `<div class="mv-teach" id="${id}-teach" data-runtime="MVTeach"></div>`],
    readout: escapeHtml(readoutTeX(mode, s)),
  }).replace('data-figure="kac-cells"', `data-figure="kac-cells" data-mode="${mode}"`);
}

export function renderScript() {
  return '';
}
