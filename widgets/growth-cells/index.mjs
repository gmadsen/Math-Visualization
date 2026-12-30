// ABOUTME: Renderer for the board of the stochastic PDE page: the widget chrome, the static form (the opening state,
// ABOUTME: drawn by the scene the live figure uses) and the controls the module wires.
//
// No script: the template loads js/figures/growth-cells.mjs on the page
// (it finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget } from '../_shared/static-figure.mjs';
import { draw, opening, readoutTeX, sizeOf } from '../../js/figures/growth-cells-scene.mjs';

const DESC = 'A surface made of ten slopes, at first one deep valley. Blocks fall into valleys and turn each of them into a small hill.';

export function renderMarkup(params) {
  const { widgetId: id, title, hint } = params, mode = 'corner', [w, h] = sizeOf(), s = opening(mode);
  return figureWidget({
    widgetId: id,
    figure: 'growth-cells',
    title,
    hint,
    boardClass: 'mv-table-board',
    board: `<svg viewBox="0 0 ${w} ${h}" role="img"><title>${escapeHtml(title)}</title><desc>${escapeHtml(DESC)}</desc><g class="mv-cells">${draw(mode, s)}</g></svg>`,
    controls: [`<button type="button" id="${id}-reset">Reset</button>`, `<div class="mv-teach" id="${id}-teach" data-runtime="MVTeach"></div>`],
    readout: escapeHtml(readoutTeX(mode, s)),
  }).replace('data-figure="growth-cells"', `data-figure="growth-cells" data-mode="${mode}"`);
}

export function renderScript() {
  return '';
}
