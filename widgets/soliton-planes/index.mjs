// ABOUTME: Renderer for the page on integrable systems's figures; the figures are in js/figures/soliton-planes-scene.mjs.
//
// No script: the template loads js/figures/soliton-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/soliton-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('soliton-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
