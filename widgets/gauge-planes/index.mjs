// ABOUTME: Renderer for the page on gauge theory's figures; the figures are in js/figures/gauge-planes-scene.mjs.
//
// No script: the template loads js/figures/gauge-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/gauge-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('gauge-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
