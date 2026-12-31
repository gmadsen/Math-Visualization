// ABOUTME: Renderer for the figures of the page on birational geometry; the figures are in js/figures/mori-planes-scene.mjs.
//
// No script: the template loads js/figures/mori-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/mori-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('mori-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
