// ABOUTME: Renderer for the sheaves page's figures; the figures are in js/figures/sheaf-planes-scene.mjs.
//
// No script: the template loads js/figures/sheaf-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/sheaf-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('sheaf-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
