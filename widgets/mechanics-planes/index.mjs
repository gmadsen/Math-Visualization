// ABOUTME: Renderer for the page on classical mechanics's figures; the figures are in js/figures/mechanics-planes-scene.mjs.
//
// No script: the template loads js/figures/mechanics-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/mechanics-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('mechanics-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
