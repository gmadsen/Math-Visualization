// ABOUTME: Renderer for the page on quantum field theory's figures; the figures are in js/figures/vacuum-planes-scene.mjs.
//
// No script: the template loads js/figures/vacuum-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/vacuum-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('vacuum-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
