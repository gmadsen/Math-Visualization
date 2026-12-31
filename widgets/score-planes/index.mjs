// ABOUTME: Renderer for the diffusion models page's figures; the figures are in js/figures/score-planes-scene.mjs.
//
// No script: the template loads js/figures/score-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/score-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('score-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
