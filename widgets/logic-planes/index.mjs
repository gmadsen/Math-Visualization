// ABOUTME: Renderer for the first-order logic page's figures; the figures are in js/figures/logic-planes-scene.mjs.
//
// No script: the template loads js/figures/logic-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/logic-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('logic-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
