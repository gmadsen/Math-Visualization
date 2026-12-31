// ABOUTME: Renderer for the figures of the page quadratic-reciprocity on JSXGraph; they are drawn in js/figures/residue-planes-scene.mjs.
//
// No script: the template loads js/figures/residue-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/residue-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('residue-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
