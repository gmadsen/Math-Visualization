// ABOUTME: Renderer for the figures of the page on deformation theory; the figures are in js/figures/lift-planes-scene.mjs.
//
// No script: the template loads js/figures/lift-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/lift-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('lift-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
