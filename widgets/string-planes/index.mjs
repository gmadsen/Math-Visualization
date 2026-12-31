// ABOUTME: Renderer for the page on string theory's figures; the figures are in js/figures/string-planes-scene.mjs.
//
// No script: the template loads js/figures/string-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/string-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('string-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
