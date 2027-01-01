// ABOUTME: Renderer for the figures of the page on toric varieties; the figures are in js/figures/cone-planes-scene.mjs.
//
// No script: the template loads js/figures/cone-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/cone-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('cone-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
