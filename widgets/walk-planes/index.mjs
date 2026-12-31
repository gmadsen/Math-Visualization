// ABOUTME: Renderer for the random walks page's figures; the figures are in js/figures/walk-planes-scene.mjs.
//
// No script: the template loads js/figures/walk-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/walk-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('walk-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
