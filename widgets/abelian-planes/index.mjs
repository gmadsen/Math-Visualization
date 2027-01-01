// ABOUTME: Renderer for the figures of the page on abelian varieties; the figures are in js/figures/abelian-planes-scene.mjs.
//
// No script: the template loads js/figures/abelian-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/abelian-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('abelian-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
