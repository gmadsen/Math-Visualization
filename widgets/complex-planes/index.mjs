// ABOUTME: Renderer for the complex analysis page's figures on planes; the figures are in js/figures/complex-planes-scene.mjs.
//
// No script: the template loads js/figures/complex-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/complex-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('complex-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
