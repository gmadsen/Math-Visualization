// ABOUTME: Renderer for the figures of the page on the étale fundamental group; the figures are in js/figures/sheet-planes-scene.mjs.
//
// No script: the template loads js/figures/sheet-planes.mjs on the page (it
// finds the widgets by data-figure), so renderScript is empty.

import { planeFigure } from '../_shared/plane-figure.mjs';
import { FIGURES } from '../../js/figures/sheet-planes-scene.mjs';

export function renderMarkup(params) {
  return planeFigure('sheet-planes', FIGURES, params);
}

export function renderScript() {
  return '';
}
