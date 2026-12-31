// ABOUTME: Renderer for the page on polytopes and Ehrhart theory's figures; the figures are in js/figures/polytope-planes-scene.mjs.
//
// No script: the template loads js/figures/polytope-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/polytope-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('polytope-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
