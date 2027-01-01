// ABOUTME: Renderer for the figures of the page on algebraic spaces; the figures are in js/figures/atlas-planes-scene.mjs.
//
// No script: the template loads js/figures/atlas-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/atlas-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('atlas-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
