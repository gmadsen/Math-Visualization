// ABOUTME: Renderer for the figures of the page heights-arithmetic-geometry on JSXGraph; they are drawn in js/figures/height-planes-scene.mjs.
//
// No script: the template loads js/figures/height-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/height-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('height-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
