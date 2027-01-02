// ABOUTME: Renderer for the figures of the page on model categories; the figures are in js/figures/fill-planes-scene.mjs.
//
// No script: the template loads js/figures/fill-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/fill-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('fill-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
