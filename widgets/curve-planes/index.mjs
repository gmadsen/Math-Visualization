// ABOUTME: Renderer for the page on algebraic curves's figures; the figures are in js/figures/curve-planes-scene.mjs.
//
// No script: the template loads js/figures/curve-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/curve-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('curve-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
