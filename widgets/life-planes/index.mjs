// ABOUTME: Renderer for the mathematical biology page's figures; the figures are in js/figures/life-planes-scene.mjs.
//
// No script: the template loads js/figures/life-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/life-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('life-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
