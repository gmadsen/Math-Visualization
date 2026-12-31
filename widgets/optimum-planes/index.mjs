// ABOUTME: Renderer for the page on combinatorial optimization's figures; the figures are in js/figures/optimum-planes-scene.mjs.
//
// No script: the template loads js/figures/optimum-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/optimum-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('optimum-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
