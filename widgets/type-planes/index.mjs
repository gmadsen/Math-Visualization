// ABOUTME: Renderer for the page on type theory's figures; the figures are in js/figures/type-planes-scene.mjs.
//
// No script: the template loads js/figures/type-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/type-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('type-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
