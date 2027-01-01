// ABOUTME: Renderer for the figures of the page on mathematical chaos; the figures are in js/figures/chaos-planes-scene.mjs.
//
// No script: the template loads js/figures/chaos-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/chaos-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('chaos-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
