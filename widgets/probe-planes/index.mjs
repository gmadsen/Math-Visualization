// ABOUTME: Renderer for the figures of the page on the functor of points; the figures are in js/figures/probe-planes-scene.mjs.
//
// No script: the template loads js/figures/probe-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/probe-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('probe-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
