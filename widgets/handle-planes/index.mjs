// ABOUTME: Renderer for the figures of the page on surgery theory; the figures are in js/figures/handle-planes-scene.mjs.
//
// No script: the template loads js/figures/handle-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/handle-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('handle-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
