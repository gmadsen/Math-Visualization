// ABOUTME: Renderer for the figures of the page on wavelets; the figures are in js/figures/wavelet-planes-scene.mjs.
//
// No script: the template loads js/figures/wavelet-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/wavelet-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('wavelet-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
