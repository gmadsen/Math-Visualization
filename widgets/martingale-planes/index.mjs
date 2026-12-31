// ABOUTME: Renderer for the stochastic processes page's figures; the figures are in js/figures/martingale-planes-scene.mjs.
//
// No script: the template loads js/figures/martingale-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/martingale-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('martingale-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
