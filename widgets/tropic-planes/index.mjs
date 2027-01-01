// ABOUTME: Renderer for the figures of the page on tropical geometry; the figures are in js/figures/tropic-planes-scene.mjs.
//
// No script: the template loads js/figures/tropic-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/tropic-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('tropic-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
