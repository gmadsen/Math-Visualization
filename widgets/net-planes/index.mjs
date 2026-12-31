// ABOUTME: Renderer for the deep learning theory page's figures; the figures are in js/figures/net-planes-scene.mjs.
//
// No script: the template loads js/figures/net-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/net-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('net-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
