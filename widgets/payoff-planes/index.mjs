// ABOUTME: Renderer for the page on game theory's figures; the figures are in js/figures/payoff-planes-scene.mjs.
//
// No script: the template loads js/figures/payoff-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/payoff-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('payoff-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
