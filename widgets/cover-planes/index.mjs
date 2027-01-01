// ABOUTME: Renderer for the figures of the page on forms of half-integral weight; the figures are in js/figures/cover-planes-scene.mjs.
//
// No script: the template loads js/figures/cover-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/cover-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('cover-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
