// ABOUTME: Renderer for the page on statistical mechanics's figures; the figures are in js/figures/ensemble-planes-scene.mjs.
//
// No script: the template loads js/figures/ensemble-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/ensemble-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('ensemble-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
