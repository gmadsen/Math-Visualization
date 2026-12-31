// ABOUTME: Renderer for the page on general relativity's figures; the figures are in js/figures/falling-planes-scene.mjs.
//
// No script: the template loads js/figures/falling-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/falling-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('falling-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
