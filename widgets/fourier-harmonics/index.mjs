// ABOUTME: Renderer for the fourier-harmonics figure module (#846): coordinated Fourier partial sum,
// ABOUTME: rotating phasor chain, coefficient bars, selectable/mutable expression strip, and MVTeach prediction.

import { escapeHtml } from '../_shared/escape.mjs';
import { figureWidget } from '../_shared/static-figure.mjs';
import { N_MAX, N_MIN, START, STATIC_STATE, readoutTeX, renderSvg } from '../../js/figures/fourier-harmonics-scene.mjs';

const DESC = 'Jump wave Fourier partial sum with 4 odd harmonics comparing the full sum against the sum with k=1 muted, beside tip-to-tail rotating phasors and harmonic coefficient bars at phase x = 0.25.';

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
    after: `<div class="mv-harm-expr" id="${id}-expr" role="group" aria-label="Harmonic terms in the partial sum"></div>`,
    controls: [
      `<span class="mv-field" id="${id}-target" role="group" aria-label="Target periodic wave">`
        + `<button type="button" data-v="jump" class="active" aria-pressed="true">a jump</button>`
        + `<button type="button" data-v="tent" aria-pressed="false">a tent</button>`
        + `</span>`
        + `<span class="mv-field">`
        + `<button type="button" id="${id}-mute" aria-pressed="false">Mute k = ${START.selectedK}</button>`
        + `<button type="button" id="${id}-restore" hidden disabled>Restore all</button>`
        + `<button type="button" id="${id}-play" aria-pressed="false">Play phase</button>`
        + `<button type="button" id="${id}-reset">Reset</button>`
        + `</span>`,
      `<span class="mv-slider">`
        + `<label for="${id}-n">Terms $N$</label>`
        + `<input type="range" id="${id}-n" min="${N_MIN}" max="${N_MAX}" step="1" value="${START.nTerms}">`
        + `<span id="${id}-n-v">${START.nTerms} (up to k=${2 * START.nTerms - 1})</span>`
        + `</span>`
        + `<span class="mv-slider">`
        + `<label for="${id}-phase">Phase $x$</label>`
        + `<input type="range" id="${id}-phase" min="0" max="100" step="1" value="${Math.round((START.phase + 0.5) * 100)}">`
        + `<span id="${id}-phase-v">x = ${START.phase.toFixed(2)}</span>`
        + `</span>`,
    ],
    readout: escapeHtml(readoutTeX(STATIC_STATE)),
  });
}

export function renderScript() {
  return '';
}
