// ABOUTME: Renderer for the figures of the page bezout on JSXGraph; they are drawn in js/figures/bezout-planes-scene.mjs.
//
// No script: the template loads js/figures/bezout-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/bezout-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('bezout-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
