// ABOUTME: Renderer for the étale cohomology page's figures; the figures are in js/figures/etale-planes-scene.mjs.
//
// No script: the template loads js/figures/etale-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/etale-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('etale-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
