// ABOUTME: Renderer for the figures of the page on the index theorem; the figures are in js/figures/index-planes-scene.mjs.
//
// No script: the template loads js/figures/index-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/index-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('index-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
