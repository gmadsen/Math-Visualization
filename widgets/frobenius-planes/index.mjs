// ABOUTME: Renderer for the page on Frobenius and reciprocity's figures; the figures are in js/figures/frobenius-planes-scene.mjs.
//
// No script: the template loads js/figures/frobenius-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/frobenius-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('frobenius-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
