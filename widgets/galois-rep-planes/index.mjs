// ABOUTME: Renderer for the page on Galois representations's figures; the figures are in js/figures/galois-rep-planes-scene.mjs.
//
// No script: the template loads js/figures/galois-rep-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/galois-rep-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('galois-rep-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
