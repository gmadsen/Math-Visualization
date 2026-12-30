// ABOUTME: Renderer for the representation theory page's figures; the figures are in js/figures/representation-planes-scene.mjs.
//
// No script: the template loads js/figures/representation-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/representation-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('representation-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
