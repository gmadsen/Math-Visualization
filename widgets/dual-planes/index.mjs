// ABOUTME: Renderer for the figures of the page mirror-symmetry on JSXGraph; they are drawn in js/figures/dual-planes-scene.mjs.
//
// No script: the template loads js/figures/dual-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/dual-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('dual-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
