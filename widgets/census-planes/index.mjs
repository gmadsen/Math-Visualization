// ABOUTME: Renderer for the figures of the page on arithmetic statistics; the figures are in js/figures/census-planes-scene.mjs.
//
// No script: the template loads js/figures/census-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/census-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('census-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
