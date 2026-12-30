// ABOUTME: Renderer for the boards of the combinatorial games page: the widget chrome, the static form (the opening state,
// ABOUTME: drawn by the scene the live figure uses) and the controls the module wires.
//
// No script: the template loads js/figures/game-cells.mjs on the page
// (it finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget } from '../_shared/static-figure.mjs';
import { draw, opening, readoutTeX, sizeOf } from '../../js/figures/game-cells-scene.mjs';

const DESC = {
  marks: 'The numbers from 0 to 23, each marked as lost or won for the player to move, and six buttons for the numbers of coins that may be taken.',
  nim: 'Three heaps of coins with their sizes in binary. For each binary column it says whether the number of 1s is even or odd.',
  mex: 'A position G with options of chosen values, its own value above them, and a heap of coins beside it.',
  domino: 'A region of squares in a 3 by 3 grid, and who wins on it when Left begins and when Right begins.',
  stalk: 'A stalk of blue and pink pieces on the ground, what each piece adds to the value, and the value on a number line.',
};

export function renderMarkup(params) {
  const { widgetId: id, mode, title, hint } = params, [w, h] = sizeOf(mode), s = opening(mode);
  return figureWidget({
    widgetId: id,
    figure: 'game-cells',
    title,
    hint,
    boardClass: 'mv-table-board',
    board: `<svg viewBox="0 0 ${w} ${h}" role="img"><title>${escapeHtml(title)}</title><desc>${escapeHtml(DESC[mode])}</desc><g class="mv-cells">${draw(mode, s)}</g></svg>`,
    controls: [`<button type="button" id="${id}-reset">Reset</button>`, `<div class="mv-teach" id="${id}-teach" data-runtime="MVTeach"></div>`],
    readout: escapeHtml(readoutTeX(mode, s)),
  }).replace('data-figure="game-cells"', `data-figure="game-cells" data-mode="${mode}"`);
}

export function renderScript() {
  return '';
}
