// ABOUTME: Renderer for the algebraic number theory page's figures; the figures are in js/figures/integer-planes-scene.mjs.
//
// No script: the template loads js/figures/integer-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/integer-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('integer-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
