// ABOUTME: Renderer for the algebraic de Rham cohomology page's figures; the figures are in js/figures/bezout-planes-scene.mjs.
//
// No script: the template loads js/figures/bezout-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/bezout-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('bezout-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
