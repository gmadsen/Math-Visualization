// ABOUTME: Renderer for the page on computability's figures; the figures are in js/figures/machine-planes-scene.mjs.
//
// No script: the template loads js/figures/machine-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/machine-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('machine-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
