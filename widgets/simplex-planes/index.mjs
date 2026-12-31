// ABOUTME: Renderer for the page on simplicial complexes's figures; the figures are in js/figures/simplex-planes-scene.mjs.
//
// No script: the template loads js/figures/simplex-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/simplex-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('simplex-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
