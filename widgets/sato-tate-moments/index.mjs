// ABOUTME: Renderer for the sato-tate-moments figure module: the widget chrome, its static form (the opening bars) and
// ABOUTME: the chart, controls and prediction the module brings to life.
//
// No script: the template loads js/figures/sato-tate-moments.mjs on the page
// (it finds the widget by data-figure), so renderScript is empty.

import { figureWidget } from '../_shared/static-figure.mjs';
import { BOUNDS, CURVES, START, barsSvg, readoutTeX } from '../../js/figures/sato-tate-moments-scene.mjs';

export function renderMarkup(params) {
  const id = params.widgetId, X = BOUNDS[START.step];
  const curves = Object.entries(CURVES).map(([key, { tex }]) => `<button type="button" data-curve="${key}">$${tex}$</button>`).join('');
  return figureWidget({
    widgetId: id,
    figure: 'sato-tate-moments',
    title: params.title,
    hint: params.hint,
    boardClass: 'mv-charted',
    board: `${barsSvg(START.key, X)}<div id="${id}-chart" class="mv-live-only"></div>`,
    controls: `<span role="group" aria-label="the curve" class="mv-field">${curves}</span>`
      + `<span class="mv-field" id="${id}-bound"><label for="${id}-x">primes up to <output id="${id}-xval">${X}</output></label><input type="range" id="${id}-x" min="0" max="${BOUNDS.length - 1}" step="1" value="${START.step}"></span>`,
    readout: readoutTeX(START.key, X),
    runtime: 'MVTeach',
  });
}

export function renderScript() {
  return '';
}
