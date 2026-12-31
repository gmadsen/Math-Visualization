// ABOUTME: Renderer for the Lie groups page's figures; the figures are in js/figures/lie-planes-scene.mjs.
//
// No script: the template loads js/figures/lie-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/lie-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('lie-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
