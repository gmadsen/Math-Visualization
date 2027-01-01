// ABOUTME: Renderer for the figures of the page on quadratic forms; the figures are in js/figures/genus-planes-scene.mjs.
//
// No script: the template loads js/figures/genus-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/genus-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('genus-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
