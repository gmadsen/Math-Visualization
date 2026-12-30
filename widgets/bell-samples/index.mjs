// ABOUTME: Renderer for the bell-samples figure module: the widget chrome, its static form (the bound and the exact
// ABOUTME: values of S) and the chart, controls and prediction the module brings to life.
//
// No script: the template loads js/figures/bell-samples.mjs on the page
// (it finds the widget by data-figure), so renderScript is empty.

import { figureWidget } from '../_shared/static-figure.mjs';
import { PAIRS, START, exactSvg } from '../../js/figures/bell-samples-scene.mjs';

export function renderMarkup(params) {
  const id = params.widgetId;
  return figureWidget({
    widgetId: id,
    figure: 'bell-samples',
    title: params.title,
    hint: params.hint,
    boardClass: 'mv-charted',
    board: `${exactSvg()}<div id="${id}-chart" class="mv-live-only"></div>`,
    controls: `<span class="mv-field" id="${id}-more"><label for="${id}-n">pairs in each group <output id="${id}-nval">${PAIRS[START.step]}</output></label><input type="range" id="${id}-n" min="0" max="${PAIRS.length - 1}" step="1" value="${START.step}"><button type="button" id="${id}-again">run 40 new experiments</button></span>`,
    readout: 'Pink marks are the exact values. No experiment has been run yet.',
    runtime: 'MVTeach',
  });
}

export function renderScript() {
  return '';
}
