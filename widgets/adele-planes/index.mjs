// ABOUTME: Renderer for the figures of the page on adèles and idèles; the figures are in js/figures/adele-planes-scene.mjs.
//
// No script: the template loads js/figures/adele-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/adele-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('adele-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
