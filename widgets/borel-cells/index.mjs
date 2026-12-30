// ABOUTME: Renderer for the boards of the descriptive set theory page: the widget chrome, the static form (the opening state,
// ABOUTME: drawn by the scene the live figure uses) and the controls the module wires.
//
// No script: the template loads js/figures/borel-cells.mjs on the page
// (it finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget } from '../_shared/static-figure.mjs';
import { draw, opening, readoutTeX, sizeOf } from '../../js/figures/borel-cells-scene.mjs';

const DESC = {
  code: 'Two operations, a range and a condition that together describe a set of sequences, drawn as a tree, and six sequences with the answer whether each is in the set.',
  derive: 'A closed set of points on a line, with buttons to build a more complicated one and to take away its isolated points.',
  game: 'A tree of three moves by two players with eight ends. The ends in the set A are marked, and each position shows who can win from there.',
};

export function renderMarkup(params) {
  const { widgetId: id, mode, title, hint } = params, [w, h] = sizeOf(mode), s = opening(mode);
  return figureWidget({
    widgetId: id,
    figure: 'borel-cells',
    title,
    hint,
    boardClass: 'mv-table-board',
    board: `<svg viewBox="0 0 ${w} ${h}" role="img"><title>${escapeHtml(title)}</title><desc>${escapeHtml(DESC[mode])}</desc><g class="mv-cells">${draw(mode, s)}</g></svg>`,
    controls: [`<button type="button" id="${id}-reset">Reset</button>`, `<div class="mv-teach" id="${id}-teach" data-runtime="MVTeach"></div>`],
    readout: escapeHtml(readoutTeX(mode, s)),
  }).replace('data-figure="borel-cells"', `data-figure="borel-cells" data-mode="${mode}"`);
}

export function renderScript() {
  return '';
}
