// ABOUTME: Renderer for the figures of the page on group cohomology; the figures are in js/figures/cocycle-planes-scene.mjs.
//
// No script: the template loads js/figures/cocycle-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/cocycle-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('cocycle-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
