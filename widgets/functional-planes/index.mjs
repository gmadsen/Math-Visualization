// ABOUTME: Renderer for the functional analysis page's figures on a plane; the figures are in js/figures/functional-planes-scene.mjs.
//
// No script: the template loads js/figures/functional-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/functional-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('functional-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
