// ABOUTME: Renderer for the page on Ramsey theory's figures; the figures are in js/figures/ramsey-planes-scene.mjs.
//
// No script: the template loads js/figures/ramsey-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/ramsey-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('ramsey-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
