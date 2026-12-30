// ABOUTME: Renderer for the differential forms page's figures; the figures are in js/figures/form-planes-scene.mjs.
//
// No script: the template loads js/figures/form-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/form-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('form-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
