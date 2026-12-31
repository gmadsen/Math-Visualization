// ABOUTME: Renderer for the algebraic de Rham cohomology page's figures; the figures are in js/figures/morse-planes-scene.mjs.
//
// No script: the template loads js/figures/morse-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/morse-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('morse-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
