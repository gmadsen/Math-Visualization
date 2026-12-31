// ABOUTME: Renderer for the figures of the page on analytic continuation; the figures are in js/figures/germ-planes-scene.mjs.
//
// No script: the template loads js/figures/germ-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/germ-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('germ-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
