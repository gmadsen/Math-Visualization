// ABOUTME: Renderer for the figures of the page on complex multiplication; the figures are in js/figures/multiplier-planes-scene.mjs.
//
// No script: the template loads js/figures/multiplier-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/multiplier-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('multiplier-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
