// ABOUTME: Renderer for the figures of the page on crystalline cohomology; the figures are in js/figures/crystal-planes-scene.mjs.
//
// No script: the template loads js/figures/crystal-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/crystal-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('crystal-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
