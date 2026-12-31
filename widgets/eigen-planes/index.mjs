// ABOUTME: Renderer for the random matrix theory page's figures; the figures are in js/figures/eigen-planes-scene.mjs.
//
// No script: the template loads js/figures/eigen-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/eigen-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('eigen-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
