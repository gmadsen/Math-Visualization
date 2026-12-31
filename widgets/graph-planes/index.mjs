// ABOUTME: Renderer for the graphical models page's figures; the figures are in js/figures/graph-planes-scene.mjs.
//
// No script: the template loads js/figures/graph-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/graph-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('graph-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
