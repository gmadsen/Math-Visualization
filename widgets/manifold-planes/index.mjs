// ABOUTME: Renderer for the smooth manifolds page's figures; the figures are in js/figures/manifold-planes-scene.mjs.
//
// No script: the template loads js/figures/manifold-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/manifold-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('manifold-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
