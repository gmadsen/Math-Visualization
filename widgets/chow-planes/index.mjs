// ABOUTME: Renderer for the intersection theory page's figures on JSXGraph; they are drawn in js/figures/chow-planes-scene.mjs.
//
// No script: the template loads js/figures/chow-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/chow-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('chow-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
