// ABOUTME: Renderer for the page on designs's figures; the figures are in js/figures/design-planes-scene.mjs.
//
// No script: the template loads js/figures/design-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/design-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('design-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
