// ABOUTME: Renderer for the L-functions page's figures; the figures are in js/figures/lfunction-planes-scene.mjs.
//
// No script: the template loads js/figures/lfunction-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/lfunction-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('lfunction-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
