// ABOUTME: Renderer for the boards of the compressed sensing page: the widget chrome, the static form (the opening state,
// ABOUTME: drawn by the scene the live figure uses) and the controls the module wires.
//
// No script: the template loads js/figures/sparse-cells.mjs on the page
// (it finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget } from '../_shared/static-figure.mjs';
import { draw, opening, readoutTeX, sizeOf } from '../../js/figures/sparse-cells-scene.mjs';

const DESC = {
  weigh: 'A table of three weighings and seven coins. An entry 1 means that the coin takes part. The last row says which coins could be named if they were fake.',
  kernel: 'Five bars, the sizes of the entries of a vector h that spans the kernel. The two largest are marked.',
  freq: 'A row of twelve frequencies, some of them measured, and a row of twelve places for a spike. Places of the same colour give the same data.',
};

export function renderMarkup(params) {
  const { widgetId: id, mode, title, hint } = params, [w, h] = sizeOf(mode), s = opening(mode);
  return figureWidget({
    widgetId: id,
    figure: 'sparse-cells',
    title,
    hint,
    boardClass: 'mv-table-board',
    board: `<svg viewBox="0 0 ${w} ${h}" role="img"><title>${escapeHtml(title)}</title><desc>${escapeHtml(DESC[mode])}</desc><g class="mv-cells">${draw(mode, s)}</g></svg>`,
    controls: [`<button type="button" id="${id}-reset">Reset</button>`, `<div class="mv-teach" id="${id}-teach" data-runtime="MVTeach"></div>`],
    readout: escapeHtml(readoutTeX(mode, s)),
  }).replace('data-figure="sparse-cells"', `data-figure="sparse-cells" data-mode="${mode}"`);
}

export function renderScript() {
  return '';
}
