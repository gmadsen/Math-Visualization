// ABOUTME: Renderer for the boards of the online learning page: the widget chrome, the static form (the opening state,
// ABOUTME: drawn by the scene the live figure uses) and the controls the module wires.
//
// No script: the template loads js/figures/online-experts.mjs on the page
// (it finds the widget by data-figure), so renderScript is empty.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget } from '../_shared/static-figure.mjs';
import { SLIDER, draw, opening, readoutTeX, sizeOf } from '../../js/figures/online-experts-scene.mjs';

const DESC = {
  leader: 'A table of ten rounds. In each round one of the experts A and B errs. The bottom row shows whom the learner follows, pink where it errs.',
  halving: 'A table of what eight experts say on five days, with the vote of the majority and the outcome below. An expert who has erred has a dash in place of an answer from the next day on.',
  hedge: 'A table of ten rounds. In each round one of the experts A and B errs. The bottom row shows the probability with which the learner follows A.',
  arms: 'Three arms. A blue bar shows the average reward of each, and a yellow bar the width added to it. They end at the upper bound.',
};

export function renderMarkup(params) {
  const { widgetId: id, mode, title, hint } = params, [w, h] = sizeOf(mode), s = opening(mode), sl = SLIDER[mode];
  const slider = sl ? `<span class="mv-slider"><label for="${id}-eta">${sl.label}</label><input type="range" id="${id}-eta" min="${sl.min}" max="${sl.max}" step="${sl.step}" value="${s.eta}"><span id="${id}-eta-v">${s.eta.toFixed(1)}</span></span>` : '';
  return figureWidget({
    widgetId: id,
    figure: 'online-experts',
    title,
    hint,
    boardClass: 'mv-table-board',
    board: `<svg viewBox="0 0 ${w} ${h}" role="img"><title>${escapeHtml(title)}</title><desc>${escapeHtml(DESC[mode])}</desc><g class="mv-cells">${draw(mode, s)}</g></svg>`,
    controls: [`${slider}<button type="button" id="${id}-reset">Reset</button>`, `<div class="mv-teach" id="${id}-teach" data-runtime="MVTeach"></div>`],
    readout: escapeHtml(readoutTeX(mode, s)),
  }).replace('data-figure="online-experts"', `data-figure="online-experts" data-mode="${mode}"`);
}

export function renderScript() {
  return '';
}
