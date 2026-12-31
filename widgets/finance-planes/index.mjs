// ABOUTME: Renderer for the page on mathematical finance's figures; the figures are in js/figures/finance-planes-scene.mjs.
//
// No script: the template loads js/figures/finance-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/finance-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('finance-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
