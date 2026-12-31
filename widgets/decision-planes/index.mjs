// ABOUTME: Renderer for the page on Markov decision processes's figures; the figures are in js/figures/decision-planes-scene.mjs.
//
// No script: the template loads js/figures/decision-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/decision-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('decision-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
