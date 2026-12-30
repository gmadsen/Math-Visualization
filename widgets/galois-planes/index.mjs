// ABOUTME: Renderer for the Galois theory page's figures; the figures are in js/figures/galois-planes-scene.mjs.
//
// No script: the template loads js/figures/galois-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/galois-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('galois-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
