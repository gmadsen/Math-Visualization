// ABOUTME: Renderer for the spectral methods for data page's figures; the figures are in js/figures/data-planes-scene.mjs.
//
// No script: the template loads js/figures/data-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/data-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('data-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
