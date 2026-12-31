// ABOUTME: Renderer for the computational molecular biology page's figures; the figures are in js/figures/gene-planes-scene.mjs.
//
// No script: the template loads js/figures/gene-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/gene-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('gene-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
