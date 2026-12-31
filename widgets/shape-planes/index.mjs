// ABOUTME: Renderer for the topological data analysis page's figures; the figures are in js/figures/shape-planes-scene.mjs.
//
// No script: the template loads js/figures/shape-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/shape-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('shape-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
