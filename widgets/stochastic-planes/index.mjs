// ABOUTME: Renderer for the stochastic calculus page's figures; the figures are in js/figures/stochastic-planes-scene.mjs.
//
// No script: the template loads js/figures/stochastic-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/stochastic-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('stochastic-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
