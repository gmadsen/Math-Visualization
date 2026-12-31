// ABOUTME: Renderer for the figures of the page continued-fractions on JSXGraph; they are drawn in js/figures/fraction-planes-scene.mjs.
//
// No script: the template loads js/figures/fraction-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/fraction-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('fraction-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
