// ABOUTME: Renderer for the page on the Dirac equation's figures; the figures are in js/figures/spinor-planes-scene.mjs.
//
// No script: the template loads js/figures/spinor-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/spinor-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('spinor-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
