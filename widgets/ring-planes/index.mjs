// ABOUTME: Renderer for the commutative algebra page's figures; the figures are in js/figures/ring-planes-scene.mjs.
//
// No script: the template loads js/figures/ring-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/ring-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('ring-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
