// ABOUTME: Renderer for the page on extremal combinatorics's figures; the figures are in js/figures/forbidden-planes-scene.mjs.
//
// No script: the template loads js/figures/forbidden-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/forbidden-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('forbidden-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
