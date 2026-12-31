// ABOUTME: Renderer for the figures of the page fixed-point-theorems on JSXGraph; they are drawn in js/figures/fixpoint-planes-scene.mjs.
//
// No script: the template loads js/figures/fixpoint-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/fixpoint-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('fixpoint-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
