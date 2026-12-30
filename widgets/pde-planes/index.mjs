// ABOUTME: Renderer for the partial differential equations page's figures; the figures are in js/figures/pde-planes-scene.mjs.
//
// No script: the template loads js/figures/pde-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/pde-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('pde-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
