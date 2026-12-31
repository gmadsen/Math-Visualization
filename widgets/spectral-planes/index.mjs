// ABOUTME: Renderer for the spectral graph theory page's figures; the figures are in js/figures/spectral-planes-scene.mjs.
//
// No script: the template loads js/figures/spectral-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/spectral-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('spectral-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
