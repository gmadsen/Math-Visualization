// ABOUTME: Renderer for the figures of the page on Kähler geometry; the figures are in js/figures/hermitian-planes-scene.mjs.
//
// No script: the template loads js/figures/hermitian-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/hermitian-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('hermitian-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
