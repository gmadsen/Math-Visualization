// ABOUTME: Renderer for the expanders page's figures; the figures are in js/figures/expander-planes-scene.mjs.
//
// No script: the template loads js/figures/expander-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/expander-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('expander-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
