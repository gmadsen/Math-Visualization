// ABOUTME: Renderer for the figures of the page operator-algebras on JSXGraph; they are drawn in js/figures/operator-planes-scene.mjs.
//
// No script: the template loads js/figures/operator-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/operator-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('operator-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
