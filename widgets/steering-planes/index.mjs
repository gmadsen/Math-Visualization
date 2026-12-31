// ABOUTME: Renderer for the page on optimal control's figures; the figures are in js/figures/steering-planes-scene.mjs.
//
// No script: the template loads js/figures/steering-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/steering-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('steering-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
