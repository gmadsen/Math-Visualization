// ABOUTME: Renderer for the fourier-harmonics figure module (#846): coordinated Fourier partial sum,
// ABOUTME: rotating phasor chain, coefficient bars, selectable/mutable expression strip, and MVTeach prediction.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget } from '../_shared/static-figure.mjs';
import { N_MAX, N_MIN, START, STATIC_STATE, readoutTeX, renderSvg } from '../../js/figures/fourier-harmonics-scene.mjs';

const DESC = 'Sum of the first 4 terms for the jump, with and without the term k=1, the arrows of the terms end to end for x=0.25, and a bar for each number c_k.';

export function renderMarkup(params) {
  const id = params.widgetId;
  return figureWidget({
    widgetId: id,
    figure: 'fourier-harmonics',
    runtime: 'MVTeach',
    title: params.title,
    hint: params.hint,
    boardClass: 'mv-fourier-board',
    board: renderSvg(STATIC_STATE, { title: escapeHtml(params.title), desc: DESC }),
    after: `<div class="row">`
      + `<span class="mv-slider">`
      + `<label for="${id}-phase">Place $x$</label>`
      + `<input type="range" id="${id}-phase" min="0" max="100" step="1" value="${Math.round((START.phase + 0.5) * 100)}">`
      + `<span id="${id}-phase-v">x = ${START.phase.toFixed(2)}</span>`
      + `</span>`
      + `<button type="button" id="${id}-play" aria-pressed="false">Play</button>`
      + `</div>`
      + `<div class="mv-harm-expr" id="${id}-expr" role="group" aria-label="The terms of the sum"></div>`,
    controls: [
      `<span class="mv-field">`
        + `<button type="button" id="${id}-mute" aria-pressed="false">Mute k = ${START.selectedK}</button>`
        + `<button type="button" id="${id}-restore" hidden disabled>Restore all</button>`
        + `</span>`
        + `<span class="mv-slider">`
        + `<label for="${id}-n">Terms $m$</label>`
        + `<input type="range" id="${id}-n" min="${N_MIN}" max="${N_MAX}" step="1" value="${START.nTerms}">`
        + `<span id="${id}-n-v">${START.nTerms} (up to k = ${2 * START.nTerms - 1})</span>`
        + `</span>`,
      `<span class="mv-field" id="${id}-target" role="group" aria-label="The function">`
        + `<button type="button" data-v="jump" class="active" aria-pressed="true">a jump</button>`
        + `<button type="button" data-v="tent" aria-pressed="false">a tent</button>`
        + `</span>`
        + `<button type="button" id="${id}-reset">Reset</button>`,
    ],
    readout: escapeHtml(readoutTeX(STATIC_STATE)),
  });
}

export function renderScript() {
  return '';
}
