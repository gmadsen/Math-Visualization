// ABOUTME: Renderer for the projective plane page's figures; the figures are in js/figures/projective-planes-scene.mjs.
//
// No script: the template loads js/figures/projective-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/projective-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('projective-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
