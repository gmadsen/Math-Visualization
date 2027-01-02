// ABOUTME: Renderer for the figures of the page on geometric measure theory; the figures are in js/figures/rough-planes-scene.mjs.
//
// No script: the template loads js/figures/rough-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/rough-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('rough-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
