// ABOUTME: Renderer for the figures of the page on Brill–Noether theory; the figures are in js/figures/series-planes-scene.mjs.
//
// No script: the template loads js/figures/series-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/series-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('series-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
