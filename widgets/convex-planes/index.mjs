// ABOUTME: Renderer for the page on convex optimization's figures; the figures are in js/figures/convex-planes-scene.mjs.
//
// No script: the template loads js/figures/convex-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/convex-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('convex-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
