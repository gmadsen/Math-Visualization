// ABOUTME: Renderer for the statistical learning theory page's figures; the figures are in js/figures/learning-planes-scene.mjs.
//
// No script: the template loads js/figures/learning-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/learning-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('learning-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
