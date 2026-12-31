// ABOUTME: Renderer for the figures of the page cohomology-and-duality on JSXGraph; they are drawn in js/figures/duality-planes-scene.mjs.
//
// No script: the template loads js/figures/duality-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/duality-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('duality-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
