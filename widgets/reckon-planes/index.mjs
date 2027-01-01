// ABOUTME: Renderer for the figures of the page on computational number theory; the figures are in js/figures/reckon-planes-scene.mjs.
//
// No script: the template loads js/figures/reckon-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/reckon-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('reckon-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
