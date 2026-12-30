// ABOUTME: Renderer for the modular forms page's figures; the figures are in js/figures/modular-planes-scene.mjs.
//
// No script: the template loads js/figures/modular-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/modular-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('modular-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
