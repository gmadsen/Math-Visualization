// ABOUTME: Renderer for the sheaf cohomology page's figures; the figures are in js/figures/cohomology-planes-scene.mjs.
//
// No script: the template loads js/figures/cohomology-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/cohomology-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('cohomology-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
