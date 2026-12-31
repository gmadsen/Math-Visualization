// ABOUTME: Renderer for the p-adic numbers page's figures; the figures are in js/figures/padic-planes-scene.mjs.
//
// No script: the template loads js/figures/padic-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/padic-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('padic-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
