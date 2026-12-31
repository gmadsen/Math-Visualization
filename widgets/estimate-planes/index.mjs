// ABOUTME: Renderer for the page on Kalman filtering's figures; the figures are in js/figures/estimate-planes-scene.mjs.
//
// No script: the template loads js/figures/estimate-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/estimate-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('estimate-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
