// ABOUTME: Renderer for the real analysis page's figures; the figures are in js/figures/analysis-planes-scene.mjs.
//
// No script: the template loads js/figures/analysis-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/analysis-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('analysis-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
