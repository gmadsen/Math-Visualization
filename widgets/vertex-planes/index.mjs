// ABOUTME: Renderer for the figures of the page on vertex operator algebras; the figures are in js/figures/vertex-planes-scene.mjs.
//
// No script: the template loads js/figures/vertex-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/vertex-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('vertex-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
