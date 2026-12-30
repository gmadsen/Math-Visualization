// ABOUTME: Renderer for the elliptic curves page's figures; the figures are in js/figures/elliptic-planes-scene.mjs.
//
// No script: the template loads js/figures/elliptic-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/elliptic-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('elliptic-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
