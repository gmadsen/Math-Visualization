// ABOUTME: Renderer for the figures of the page theta-functions on JSXGraph; they are drawn in js/figures/theta-planes-scene.mjs.
//
// No script: the template loads js/figures/theta-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/theta-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('theta-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
