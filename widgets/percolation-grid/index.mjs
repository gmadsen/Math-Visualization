// ABOUTME: Renderer for the grids and the random graph of the percolation page: the widget chrome, the static form (the
// ABOUTME: opening state, drawn by the scene the live figure uses) and the controls the module wires.
//
// No script: the template loads js/figures/percolation-grid.mjs on the page
// (it finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget } from '../_shared/static-figure.mjs';
import { SLIDER, draw, opening, readoutTeX, sizeOf } from '../../js/figures/percolation-grid-scene.mjs';

const BUTTONS = {
  build: [], circuit: [],
  couple: [['sample', 'New sample']],
  graph: [['sample', 'New sample']],
  dual: [['one', 'Random pattern'], ['many', '50 random patterns']],
};
const DESC = {
  build: 'A grid of points with links between neighbours. Open links are drawn as thick lines, closed links as faint dashes. A cluster that crosses from left to right is yellow.',
  couple: 'The open links in a box of 23 by 15 points. The cluster of the centre is yellow, another cluster that crosses from left to right is blue.',
  circuit: 'A grid of 9 by 9 points. The cluster of the centre is yellow. If it stays inside, a pink closed circuit runs round it.',
  dual: 'A grid of 5 by 4 points between two yellow sides, and its dual grid between a pink top and bottom. Open links are yellow lines; for each closed link the dual link is a dotted pink line. The crossing that exists is drawn thick.',
  graph: '60 points with random links between them. The largest cluster is yellow, the second largest blue.',
};

export function renderMarkup(params) {
  const { widgetId: id, mode, title, hint } = params, [w, h] = sizeOf(mode), s = opening(mode), sl = SLIDER[mode];
  const slider = sl ? `<span class="mv-slider"><label for="${id}-p">${sl.label}</label><input type="range" id="${id}-p" min="${sl.min}" max="${sl.max}" step="${sl.step}" value="${s.p}"><span id="${id}-p-v">${s.p.toFixed(2)}</span></span>` : '';
  const buttons = [...BUTTONS[mode], ['reset', 'Reset']].map(([part, text]) => `<button type="button" id="${id}-${part}">${text}</button>`).join('');
  return figureWidget({
    widgetId: id,
    figure: 'percolation-grid',
    title,
    hint,
    boardClass: 'mv-lattice',
    board: `<svg viewBox="0 0 ${w} ${h}" role="img"><title>${escapeHtml(title)}</title><desc>${escapeHtml(DESC[mode])}</desc><g class="mv-net">${draw(mode, s)}</g></svg>`,
    controls: [`${slider}${buttons}`, `<div class="mv-teach" id="${id}-teach" data-runtime="MVTeach"></div>`],
    readout: escapeHtml(readoutTeX(mode, s)),
  }).replace('data-figure="percolation-grid"', `data-figure="percolation-grid" data-mode="${mode}"`);
}

export function renderScript() {
  return '';
}
