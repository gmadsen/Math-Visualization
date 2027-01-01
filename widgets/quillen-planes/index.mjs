// ABOUTME: Renderer for the figures of the page on algebraic K-theory; the figures are in js/figures/quillen-planes-scene.mjs.
//
// No script: the template loads js/figures/quillen-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/quillen-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('quillen-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
