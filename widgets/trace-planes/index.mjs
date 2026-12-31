// ABOUTME: Renderer for the figures of the page on the Sato–Tate law; the figures are in js/figures/trace-planes-scene.mjs.
//
// No script: the template loads js/figures/trace-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/trace-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('trace-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
