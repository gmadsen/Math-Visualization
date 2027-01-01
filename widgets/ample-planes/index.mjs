// ABOUTME: Renderer for the figures of the page on positivity and ample line bundles; the figures are in js/figures/ample-planes-scene.mjs.
//
// No script: the template loads js/figures/ample-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/ample-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('ample-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
