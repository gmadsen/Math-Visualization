// ABOUTME: Renderer for the figures of the page on D-modules; the figures are in js/figures/weyl-planes-scene.mjs.
//
// No script: the template loads js/figures/weyl-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/weyl-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('weyl-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
