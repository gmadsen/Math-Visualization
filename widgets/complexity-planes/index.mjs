// ABOUTME: Renderer for the complexity theory page's figures; the figures are in js/figures/complexity-planes-scene.mjs.
//
// No script: the template loads js/figures/complexity-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/complexity-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('complexity-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
