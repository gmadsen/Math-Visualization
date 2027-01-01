// ABOUTME: Renderer for the figures of the page on Gröbner bases; the figures are in js/figures/staircase-planes-scene.mjs.
//
// No script: the template loads js/figures/staircase-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/staircase-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('staircase-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
