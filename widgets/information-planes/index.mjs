// ABOUTME: Renderer for the information theory page's figures; the figures are in js/figures/information-planes-scene.mjs.
//
// No script: the template loads js/figures/information-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/information-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('information-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
