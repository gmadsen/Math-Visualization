// ABOUTME: Renderer for the page on the three-body problem's figures; the figures are in js/figures/gravity-planes-scene.mjs.
//
// No script: the template loads js/figures/gravity-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/gravity-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('gravity-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
