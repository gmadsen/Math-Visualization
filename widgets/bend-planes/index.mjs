// ABOUTME: Renderer for the figures of the page on differential geometry; the figures are in js/figures/bend-planes-scene.mjs.
//
// No script: the template loads js/figures/bend-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/bend-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('bend-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
