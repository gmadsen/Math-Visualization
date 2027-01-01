// ABOUTME: Renderer for the figures of the page on geometry in positive characteristic; the figures are in js/figures/charp-planes-scene.mjs.
//
// No script: the template loads js/figures/charp-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/charp-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('charp-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
