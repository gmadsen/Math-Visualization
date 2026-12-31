// ABOUTME: Renderer for the page on order theory's figures; the figures are in js/figures/order-planes-scene.mjs.
//
// No script: the template loads js/figures/order-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/order-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('order-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
