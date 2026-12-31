// ABOUTME: Renderer for the Riemann surfaces page's figures; the figures are in js/figures/riemann-planes-scene.mjs.
//
// No script: the template loads js/figures/riemann-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/riemann-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('riemann-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
