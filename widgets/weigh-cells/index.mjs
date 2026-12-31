// ABOUTME: Renderer for the board of the page on linear models: the widget chrome, the static form (the opening state,
// ABOUTME: drawn by the scene the live figure uses) and the controls the module wires.
//
// No script: the template loads js/figures/weigh-cells.mjs on the page
// (it finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget } from '../_shared/static-figure.mjs';
import { draw, opening, readoutTeX, sizeOf } from '../../js/figures/weigh-cells-scene.mjs';

const DESC = {
  plan: 'A table with a row for each of four weighings and a column for each of three objects. Below it the variance of each estimated weight.',
};

export function renderMarkup(params) {
  const { widgetId: id, mode, title, hint } = params, [w, h] = sizeOf(mode), s = opening(mode);
  return figureWidget({
    widgetId: id,
    figure: 'weigh-cells',
    title,
    hint,
    boardClass: 'mv-table-board',
    board: `<svg viewBox="0 0 ${w} ${h}" role="img"><title>${escapeHtml(title)}</title><desc>${escapeHtml(DESC[mode])}</desc><g class="mv-cells">${draw(mode, s)}</g></svg>`,
    controls: [`<button type="button" id="${id}-reset">Reset</button>`, `<div class="mv-teach" id="${id}-teach" data-runtime="MVTeach"></div>`],
    readout: escapeHtml(readoutTeX(mode, s)),
  }).replace('data-figure="weigh-cells"', `data-figure="weigh-cells" data-mode="${mode}"`);
}

export function renderScript() {
  return '';
}
