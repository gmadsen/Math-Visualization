// ABOUTME: Renderer for the figures of the page on numerical analysis; the figures are in js/figures/accuracy-planes-scene.mjs.
//
// No script: the template loads js/figures/accuracy-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/accuracy-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('accuracy-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
