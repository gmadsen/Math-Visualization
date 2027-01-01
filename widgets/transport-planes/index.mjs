// ABOUTME: Renderer for the figures of the page on optimal transport; the figures are in js/figures/transport-planes-scene.mjs.
//
// No script: the template loads js/figures/transport-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/transport-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('transport-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
