// ABOUTME: Renderer for the page on distributions and Sobolev spaces's figures; the figures are in js/figures/sobolev-planes-scene.mjs.
//
// No script: the template loads js/figures/sobolev-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/sobolev-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('sobolev-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
