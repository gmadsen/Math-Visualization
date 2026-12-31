// ABOUTME: Renderer for the page on graph theory's figures; the figures are in js/figures/network-planes-scene.mjs.
//
// No script: the template loads js/figures/network-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/network-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('network-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
