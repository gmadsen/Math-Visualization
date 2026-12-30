// ABOUTME: Renderer for the boards of the proof theory page: the widget chrome, the static form (the opening state,
// ABOUTME: drawn by the scene the live figure uses) and the controls the module wires.
//
// No script: the template loads js/figures/proof-cells.mjs on the page
// (it finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget } from '../_shared/static-figure.mjs';
import { draw, opening, readoutTeX, sizeOf } from '../../js/figures/proof-cells-scene.mjs';

const DESC = {
  prove: 'A sequent at the bottom of a derivation tree. Pressing a formula writes the premises of its rule above it.',
  copies: 'Five rows of boxes. The longest box, plus 16, is made of two boxes plus 8, and so on up to single steps. Lemmas are written once and used twice.',
  hydra: 'A body with one neck that carries two heads. Below it stands its ordinal, omega squared.',
};

export function renderMarkup(params) {
  const { widgetId: id, mode, title, hint } = params, [w, h] = sizeOf(mode), s = opening(mode);
  return figureWidget({
    widgetId: id,
    figure: 'proof-cells',
    title,
    hint,
    boardClass: 'mv-table-board',
    board: `<svg viewBox="0 0 ${w} ${h}" role="img"><title>${escapeHtml(title)}</title><desc>${escapeHtml(DESC[mode])}</desc><g class="mv-cells">${draw(mode, s)}</g></svg>`,
    controls: [`<button type="button" id="${id}-reset">Reset</button>`, `<div class="mv-teach" id="${id}-teach" data-runtime="MVTeach"></div>`],
    readout: escapeHtml(readoutTeX(mode, s)),
  }).replace('data-figure="proof-cells"', `data-figure="proof-cells" data-mode="${mode}"`);
}

export function renderScript() {
  return '';
}
