// ABOUTME: Renderer for the figures of the page characteristic-classes on JSXGraph; they are drawn in js/figures/class-planes-scene.mjs.
//
// No script: the template loads js/figures/class-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/class-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('class-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
