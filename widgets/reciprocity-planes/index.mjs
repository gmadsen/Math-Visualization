// ABOUTME: Renderer for the figures of the page on the Langlands program; the figures are in js/figures/reciprocity-planes-scene.mjs.
//
// No script: the template loads js/figures/reciprocity-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/reciprocity-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('reciprocity-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
