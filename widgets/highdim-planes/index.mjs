// ABOUTME: Renderer for the high-dimensional geometry page's figures; the figures are in js/figures/highdim-planes-scene.mjs.
//
// No script: the template loads js/figures/highdim-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/highdim-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('highdim-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
