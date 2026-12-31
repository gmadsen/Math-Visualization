// ABOUTME: Renderer for the figures of the page calabi-yau-manifolds on JSXGraph; they are drawn in js/figures/calabi-planes-scene.mjs.
//
// No script: the template loads js/figures/calabi-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/calabi-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('calabi-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
