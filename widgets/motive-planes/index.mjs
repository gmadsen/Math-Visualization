// ABOUTME: Renderer for the figures of the page on motives; the figures are in js/figures/motive-planes-scene.mjs.
//
// No script: the template loads js/figures/motive-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/motive-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('motive-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
