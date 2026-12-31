// ABOUTME: Renderer for the figures of the page harmonic-functions on JSXGraph; they are drawn in js/figures/potential-planes-scene.mjs.
//
// No script: the template loads js/figures/potential-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/potential-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('potential-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
