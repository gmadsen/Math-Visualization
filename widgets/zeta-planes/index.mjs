// ABOUTME: Renderer for the figures of the page on zeta values; the figures are in js/figures/zeta-planes-scene.mjs.
//
// No script: the template loads js/figures/zeta-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/zeta-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('zeta-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
