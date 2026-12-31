// ABOUTME: Renderer for the Dirichlet series page's figures; the figures are in js/figures/dirichlet-planes-scene.mjs.
//
// No script: the template loads js/figures/dirichlet-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/dirichlet-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('dirichlet-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
