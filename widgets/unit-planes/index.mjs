// ABOUTME: Renderer for the figures of the page on the unit theorem of Dirichlet; the figures are in js/figures/unit-planes-scene.mjs.
//
// No script: the template loads js/figures/unit-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/unit-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('unit-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
