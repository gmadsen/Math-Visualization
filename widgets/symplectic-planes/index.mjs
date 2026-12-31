// ABOUTME: Renderer for the page on symplectic manifolds's figures; the figures are in js/figures/symplectic-planes-scene.mjs.
//
// No script: the template loads js/figures/symplectic-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/symplectic-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('symplectic-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
