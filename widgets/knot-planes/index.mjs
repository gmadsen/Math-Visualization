// ABOUTME: Renderer for the figures of the page on knot polynomials; the figures are in js/figures/knot-planes-scene.mjs.
//
// No script: the template loads js/figures/knot-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/knot-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('knot-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
