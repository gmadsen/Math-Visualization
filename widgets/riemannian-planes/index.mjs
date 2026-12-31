// ABOUTME: Renderer for the Riemannian geometry page's figures; the figures are in js/figures/riemannian-planes-scene.mjs.
//
// No script: the template loads js/figures/riemannian-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/riemannian-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('riemannian-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
