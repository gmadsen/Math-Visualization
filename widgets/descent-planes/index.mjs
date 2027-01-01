// ABOUTME: Renderer for the figures of the page on Galois cohomology; the figures are in js/figures/descent-planes-scene.mjs.
//
// No script: the template loads js/figures/descent-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/descent-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('descent-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
