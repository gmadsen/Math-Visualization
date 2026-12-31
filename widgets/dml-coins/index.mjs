// ABOUTME: Renderer for the dml-coins figure module (#848): exact standardized Binomial(n, 1/2) bars
// ABOUTME: against a fixed standard normal density curve, with static comparison SVG, pinned reference, and MVTeach prediction.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget } from '../_shared/static-figure.mjs';
import { N_MAX, N_MIN, START, STATIC_STATE, readoutTeX, renderSvg } from '../../js/figures/dml-coins-scene.mjs';

const DESC = 'Standardized Binomial(40, 1/2) bars compared with pinned Binomial(4, 1/2) dashed outline and the fixed standard normal density curve on z from -4 to 4.';

export function renderMarkup(params) {
  const id = params.widgetId;
  return figureWidget({
    widgetId: id,
    figure: 'dml-coins',
    runtime: 'MVTeach',
    title: params.title,
    hint: params.hint,
    boardClass: 'mv-dml-board',
    board: renderSvg(STATIC_STATE, { title: escapeHtml(params.title), desc: DESC }),
    controls: [
      `<span class="mv-field">`
        + `<button type="button" id="${id}-prev" aria-label="Previous flip count">Previous</button>`
        + `<button type="button" id="${id}-play" aria-pressed="false">Play</button>`
        + `<button type="button" id="${id}-next" aria-label="Next flip count">Next</button>`
        + `<button type="button" id="${id}-reset">Reset</button>`
        + `<button type="button" id="${id}-pin">Pin n = ${START.n}</button>`
        + `<button type="button" id="${id}-unpin" hidden disabled>Clear pin</button>`
        + `</span>`,
      `<span class="mv-slider">`
        + `<label for="${id}-scrub">Flips $n$</label>`
        + `<input type="range" id="${id}-scrub" min="${N_MIN}" max="${N_MAX}" step="1" value="${START.n}">`
        + `<span id="${id}-n-v">${START.n} / ${N_MAX}</span>`
        + `</span>`,
    ],
    readout: escapeHtml(readoutTeX(STATIC_STATE)),
  });
}

export function renderScript() {
  return '';
}
