// ABOUTME: Renderer for the figures of the page hodge-theory on JSXGraph; they are drawn in js/figures/period-planes-scene.mjs.
//
// No script: the template loads js/figures/period-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/period-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('period-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
