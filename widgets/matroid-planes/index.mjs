// ABOUTME: Renderer for the matroid page's figures; the figures are in js/figures/matroid-planes-scene.mjs.
//
// No script: the template loads js/figures/matroid-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/matroid-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('matroid-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
